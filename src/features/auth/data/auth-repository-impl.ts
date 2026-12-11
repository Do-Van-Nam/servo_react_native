import type { SessionManager } from '@/core/auth';
import { ok } from '@/core/types';

import { toSessionUser, toTokenPair } from './auth-dto';

import type { AuthRepository } from '../domain';
import type { AuthApi } from './auth-api';

export const createAuthRepository = (api: AuthApi, session: SessionManager): AuthRepository => ({
  async signInWithPin(role, pin) {
    const res = await api.pinLogin(role, pin);
    if (!res.ok) return res;
    await session.signIn(toTokenPair(res.value), toSessionUser(res.value.user));
    return ok(undefined);
  },
  async signOut() {
    // Revoke while the access token is still valid; a failure (offline) must not block sign-out.
    await api.logout(await session.getRefreshToken());
    await session.signOut('user');
  },
});
