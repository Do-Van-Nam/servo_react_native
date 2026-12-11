import type { AppError } from '@/core/types';

/** Staff PINs are exactly 4 digits. */
export const PIN_LENGTH = 4;

export const isCompletePin = (pin: string): boolean =>
  pin.length === PIN_LENGTH && /^\d+$/.test(pin);

/** Appends a key press, ignoring anything past PIN_LENGTH digits. */
export const appendDigit = (pin: string, digit: string): string =>
  /^\d$/.test(digit) && pin.length < PIN_LENGTH ? pin + digit : pin;

/** Why a PIN sign-in failed, in the terms the PIN screen shows. */
export type SignInFailure =
  | { readonly type: 'invalidPin' }
  | { readonly type: 'locked'; readonly retryAfterSeconds: number }
  | { readonly type: 'error'; readonly error: AppError };

/** Lock length when the backend sends no `Retry-After` hint. */
export const DEFAULT_LOCK_SECONDS = 30;

export const toSignInFailure = (error: AppError): SignInFailure => {
  // The API answers a wrong role/PIN pair with 401 INVALID_CREDENTIALS and throttles
  // repeated attempts with 429 RATE_LIMITED + Retry-After.
  if (error.code === 'INVALID_CREDENTIALS') return { type: 'invalidPin' };
  if (error.kind === 'rateLimited') {
    return { type: 'locked', retryAfterSeconds: error.retryAfterSeconds ?? DEFAULT_LOCK_SECONDS };
  }
  return { type: 'error', error };
};
