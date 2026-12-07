import { appError, err, ok, type Result, type Role } from '@/core/types';

import { isCompletePin, toSignInFailure, type SignInFailure } from './pin';

import type { AuthRepository } from './auth-repository';

export interface AuthUseCases {
  /** Signs in with a role + PIN. The session store flips to `signedIn` on success. */
  signInWithPin(role: Role, pin: string): Promise<Result<void, SignInFailure>>;
  signOut(): Promise<void>;
}

export const createAuthUseCases = (repository: AuthRepository): AuthUseCases => ({
  async signInWithPin(role, pin) {
    if (!isCompletePin(pin)) {
      return err(toSignInFailure(appError('validation', 'PIN must be 4 digits')));
    }
    const result = await repository.signInWithPin(role, pin);
    return result.ok ? ok(undefined) : err(toSignInFailure(result.error));
  },
  signOut: () => repository.signOut(),
});
