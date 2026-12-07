import type { AppError } from '../types/app-error';

/** Every query / mutation fails with an AppError (see `unwrap`). */
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: AppError;
  }
}
