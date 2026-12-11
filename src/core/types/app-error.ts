/**
 * Every failure that crosses a layer boundary is normalized to AppError.
 * `kind` drives UI (retry button, logout, field errors); `message` is for logs only —
 * user-facing text comes from i18n keyed by kind (errors namespace).
 */
export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'validation'
  | 'conflict'
  | 'rateLimited'
  | 'server'
  | 'unknown';

export interface AppError {
  readonly kind: AppErrorKind;
  readonly message: string;
  /** HTTP status when the error came from a response. */
  readonly status?: number;
  /** Machine-readable code from the backend, e.g. `INVALID_CREDENTIALS`. */
  readonly code?: string;
  /** Field-level errors (validation) keyed by field name. */
  readonly fieldErrors?: Readonly<Record<string, string>>;
  /** Seconds to wait before retrying (`rateLimited`: body `retryAfterSeconds` or `Retry-After`). */
  readonly retryAfterSeconds?: number;
  readonly cause?: unknown;
}

export const appError = (
  kind: AppErrorKind,
  message: string,
  extra: Omit<AppError, 'kind' | 'message'> = {},
): AppError => ({ kind, message, ...extra });

export const isAppError = (value: unknown): value is AppError =>
  typeof value === 'object' &&
  value !== null &&
  'kind' in value &&
  'message' in value &&
  typeof (value as { kind: unknown }).kind === 'string';

/** Errors worth an automatic retry (transient). */
export const isRetryable = (e: AppError): boolean =>
  e.kind === 'network' || e.kind === 'timeout' || e.kind === 'server';
