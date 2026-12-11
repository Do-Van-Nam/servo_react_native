import {
  create as createAxios,
  AxiosHeaders,
  isAxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';

import { toAppError } from './error-mapper';
import {
  withShortcuts,
  type HttpClient,
  type HttpRequest,
  type TokenProvider,
} from './http-client';
import { isRetryable, type AppError } from '../types/app-error';
import { err, ok } from '../types/result';
import { backoffDelay, sleep } from '../utils/time';

import type { Logger } from '../logger/logger';

export interface AxiosHttpClientOptions {
  baseURL: string;
  timeoutMs: number;
  tokenProvider: TokenProvider;
  /** Called once when the refresh token is rejected: the app signs the user out. */
  onSessionExpired: () => void;
  logger: Logger;
  maxRetries: number;
  /** Injectable for tests. */
  delay?: (attempt: number) => Promise<void>;
  instance?: AxiosInstance;
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _authRetried?: boolean;
  _skipAuth?: boolean;
}

const IDEMPOTENT = new Set(['GET', 'PUT', 'DELETE']);

/**
 * Axios implementation of HttpClient.
 * - request interceptor attaches the bearer token,
 * - response interceptor refreshes on 401 — one refresh at a time, concurrent 401s wait on the
 *   same promise (queue), the original request is replayed once; a failed refresh signs out,
 * - `request()` retries transient failures with exponential backoff, maps every failure to
 *   AppError and validates the body with zod. It never throws.
 */
export const createAxiosHttpClient = (o: AxiosHttpClientOptions): HttpClient => {
  const ax = o.instance ?? createAxios({ baseURL: o.baseURL, timeout: o.timeoutMs });
  ax.defaults.baseURL = o.baseURL;
  ax.defaults.timeout = o.timeoutMs;
  // Repeat array keys (`status=A&status=B`): what the API's query parser reads as an array.
  ax.defaults.paramsSerializer = { indexes: null };
  const wait = o.delay ?? ((attempt: number) => sleep(backoffDelay(attempt)));

  let refreshing: Promise<string | null> | null = null;
  let expiredNotified = false;
  const refreshOnce = (): Promise<string | null> => {
    refreshing ??= o.tokenProvider
      .refresh()
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  ax.interceptors.request.use(async (config: RetriableConfig) => {
    if (config._skipAuth) return config;
    const token = await o.tokenProvider.getAccessToken();
    if (token) {
      config.headers = AxiosHeaders.from(config.headers);
      config.headers.set('Authorization', `Bearer ${token}`);
      expiredNotified = false;
    }
    return config;
  });

  ax.interceptors.response.use(undefined, async (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401 || !error.config) throw error;
    const config = error.config as RetriableConfig;
    if (config._skipAuth || config._authRetried) throw error;
    const token = await refreshOnce();
    if (!token) {
      if (!expiredNotified) {
        expiredNotified = true;
        o.onSessionExpired();
      }
      throw error;
    }
    config._authRetried = true;
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('Authorization', `Bearer ${token}`);
    return ax.request(config);
  });

  const request = async <T>(req: HttpRequest<T>) => {
    const retries = req.retries ?? (IDEMPOTENT.has(req.method) ? o.maxRetries : 0);
    let lastError: AppError | undefined;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await ax.request({
          method: req.method,
          url: req.url,
          params: req.params,
          data: req.body,
          headers: req.headers,
          signal: req.signal,
          _skipAuth: req.skipAuth,
        } as RetriableConfig);
        const parsed = req.schema.safeParse(res.data);
        if (!parsed.success) {
          o.logger.error(`[http] ${req.method} ${req.url}: invalid response`, parsed.error.issues);
          return err(toAppError(parsed.error));
        }
        return ok(parsed.data);
      } catch (e) {
        lastError = toAppError(e);
        const willRetry = attempt < retries && isRetryable(lastError) && !req.signal?.aborted;
        o.logger.debug(
          `[http] ${req.method} ${req.url} failed (${lastError.kind})${willRetry ? ', retrying' : ''}`,
        );
        if (!willRetry) break;
        await wait(attempt);
      }
    }
    return err(lastError ?? toAppError(new Error('Request failed')));
  };

  return withShortcuts(request);
};
