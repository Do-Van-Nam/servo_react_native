import type { AppError } from '../types/app-error';
import type { Result } from '../types/result';

/**
 * Bridges Result-returning use cases to TanStack Query, which signals failure by rejection.
 * Only presentation hooks call this; the rejected value is always an AppError.
 */
export const unwrap = async <T>(promise: Promise<Result<T, AppError>>): Promise<T> => {
  const result = await promise;
  if (result.ok) return result.value;
  throw result.error;
};
