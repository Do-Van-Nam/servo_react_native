import type { AppError, Result, Role } from '@/core/types';

export interface AuthRepository {
  /** Verifies the PIN and, on success, starts the session (tokens + user persisted). */
  signInWithPin(role: Role, pin: string): Promise<Result<void, AppError>>;
  /** Ends the session on the server (best effort) and locally. Never fails. */
  signOut(): Promise<void>;
}
