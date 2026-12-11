import { isAxiosError } from 'axios';
import { ZodError } from 'zod';

import { appError, isAppError, type AppError } from '../types/app-error';

/**
 * What the app reads from an error body. The backend answers with RFC 9457 Problem Details
 * (`{ type, title, status, detail, code, errors: [{ path, message }] }`).
 */
interface ApiErrorBody {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

/** `errors[]` of a 400 → `{ field: message }`; the first message of a field wins. */
const readFieldErrors = (errors: unknown): Record<string, string> | undefined => {
  if (!Array.isArray(errors)) return undefined;
  const out: Record<string, string> = {};
  for (const e of errors) {
    if (typeof e !== 'object' || e === null) continue;
    const { path, message } = e as Record<string, unknown>;
    if (typeof path === 'string' && path && typeof message === 'string' && !(path in out)) {
      out[path] = message;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
};

const readBody = (data: unknown): ApiErrorBody => {
  if (typeof data !== 'object' || data === null) return {};
  const d = data as Record<string, unknown>;
  return {
    code: typeof d.code === 'string' ? d.code : undefined,
    message:
      typeof d.detail === 'string' ? d.detail : typeof d.title === 'string' ? d.title : undefined,
    fieldErrors: readFieldErrors(d.errors),
  };
};

const retryAfterHeader = (value: unknown): number | undefined => {
  const seconds = typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
};

export const statusToKind = (status: number): AppError['kind'] => {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 408) return 'timeout';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rateLimited';
  if (status >= 500) return 'server';
  return 'unknown';
};

/** Normalizes anything thrown by the transport (axios, zod, abort…) into an AppError. */
export const toAppError = (error: unknown): AppError => {
  if (isAppError(error)) return error;
  if (error instanceof ZodError) {
    return appError('unknown', 'Response does not match the expected schema', {
      code: 'INVALID_RESPONSE',
      cause: error.issues,
    });
  }
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return appError('timeout', error.message, { cause: error });
    }
    if (error.code === 'ERR_CANCELED') {
      return appError('unknown', 'Request cancelled', { code: 'CANCELLED', cause: error });
    }
    if (!error.response) {
      return appError('network', error.message || 'Network error', { cause: error });
    }
    const { status, data, headers } = error.response;
    const body = readBody(data);
    const retryAfterSeconds = retryAfterHeader((headers as Record<string, unknown>)['retry-after']);
    return appError(statusToKind(status), body.message ?? error.message, {
      status,
      code: body.code,
      fieldErrors: body.fieldErrors,
      ...(retryAfterSeconds !== undefined && { retryAfterSeconds }),
    });
  }
  if (error instanceof Error) return appError('unknown', error.message, { cause: error });
  return appError('unknown', 'Unknown error', { cause: error });
};
