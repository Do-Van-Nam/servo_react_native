import type { AppError } from '../types/app-error';
import type { Result } from '../types/result';
import type { ZodType } from 'zod';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpRequest<T> {
  method: HttpMethod;
  url: string;
  /** Validates (and types) the response body. Use `z.void()`/`z.unknown()` for empty bodies. */
  schema: ZodType<T>;
  /** Query string. Arrays repeat the key (`status=A&status=B`); undefined values are dropped. */
  params?: Record<string, string | number | boolean | readonly string[] | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Do not attach the bearer token nor try to refresh it (login, refresh). */
  skipAuth?: boolean;
  /**
   * Retries on network / timeout / 5xx. Defaults to HTTP_MAX_RETRIES for idempotent methods
   * (GET, PUT, DELETE) and 0 for POST/PATCH (avoid duplicate side effects).
   */
  retries?: number;
}

type Opts<T> = Omit<HttpRequest<T>, 'method' | 'url' | 'body'>;

/** Transport abstraction. Data sources depend on this, never on axios directly. */
export interface HttpClient {
  request<T>(req: HttpRequest<T>): Promise<Result<T, AppError>>;
  get<T>(url: string, opts: Opts<T>): Promise<Result<T, AppError>>;
  post<T>(url: string, body: unknown, opts: Opts<T>): Promise<Result<T, AppError>>;
  put<T>(url: string, body: unknown, opts: Opts<T>): Promise<Result<T, AppError>>;
  patch<T>(url: string, body: unknown, opts: Opts<T>): Promise<Result<T, AppError>>;
  delete<T>(url: string, opts: Opts<T>): Promise<Result<T, AppError>>;
}

/** Supplies and renews credentials. Implemented by core/auth. */
export interface TokenProvider {
  getAccessToken(): Promise<string | null>;
  /** Exchanges the refresh token. Resolves the new access token, or null when the session is over. */
  refresh(): Promise<string | null>;
}

/** Builds the convenience methods on top of `request`. */
export const withShortcuts = (request: HttpClient['request']): HttpClient => ({
  request,
  get: (url, opts) => request({ ...opts, method: 'GET', url }),
  post: (url, body, opts) => request({ ...opts, method: 'POST', url, body }),
  put: (url, body, opts) => request({ ...opts, method: 'PUT', url, body }),
  patch: (url, body, opts) => request({ ...opts, method: 'PATCH', url, body }),
  delete: (url, opts) => request({ ...opts, method: 'DELETE', url }),
});
