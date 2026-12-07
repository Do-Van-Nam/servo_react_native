import type { SessionUser } from '../auth/session-user';

/** Crash / error reporting abstraction. Sentry today; swap the implementation in one place. */
export interface ErrorReporter {
  captureException(error: unknown, context?: Record<string, unknown>): void;
  captureMessage(message: string, context?: Record<string, unknown>): void;
  setUser(user: SessionUser | null): void;
  addBreadcrumb(category: string, message: string, data?: Record<string, unknown>): void;
}

export const noopErrorReporter: ErrorReporter = {
  captureException() {},
  captureMessage() {},
  setUser() {},
  addBreadcrumb() {},
};
