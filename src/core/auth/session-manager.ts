import axios from 'axios';

import { sessionActions } from './session-store';
import { TokenPairSchema, type SessionUser, type TokenPair } from './session-user';
import { USER_SCOPED_KEYS } from '../storage/keys';

import type { TokenStore } from './token-store';
import type { Logger } from '../logger/logger';
import type { TokenProvider } from '../network/http-client';
import type { KeyValueStorage } from '../storage/key-value-storage';

type SignOutListener = () => void | Promise<void>;

/**
 * Owns the session lifecycle: restore on launch, sign in, refresh tokens, sign out.
 * Features hook into sign-out (clear cart, unregister push token, wipe query cache) through
 * `onSignOut`, so core does not know about them.
 */
export interface SessionManager extends TokenProvider {
  restore(): Promise<SessionUser | null>;
  signIn(tokens: TokenPair, user: SessionUser): Promise<void>;
  signOut(reason?: 'user' | 'expired'): Promise<void>;
  onSignOut(listener: SignOutListener): () => void;
  /** The stored refresh token (sent to `POST /auth/logout` so the server revokes it). */
  getRefreshToken(): Promise<string | null>;
}

export interface SessionManagerDeps {
  tokenStore: TokenStore;
  storage: KeyValueStorage;
  logger: Logger;
  /** Calls POST /auth/refresh without going through the authenticated client. */
  refreshTokens: (refreshToken: string) => Promise<TokenPair | null>;
}

export const createSessionManager = (deps: SessionManagerDeps): SessionManager => {
  const listeners = new Set<SignOutListener>();
  let signingOut = false;

  const manager: SessionManager = {
    async restore() {
      const stored = await deps.tokenStore.load();
      if (!stored) {
        sessionActions.signedOut();
        return null;
      }
      // Optimistic: the access token may be expired; the first 401 triggers a refresh.
      sessionActions.signedIn(stored.user);
      return stored.user;
    },
    async signIn(tokens, user) {
      await deps.tokenStore.save({ tokens, user });
      sessionActions.signedIn(user);
    },
    async signOut(reason = 'user') {
      if (signingOut) return;
      signingOut = true;
      try {
        deps.logger.info(`[session] sign out (${reason})`);
        await Promise.allSettled([...listeners].map((l) => l()));
        await deps.tokenStore.clear();
        USER_SCOPED_KEYS.forEach((k) => deps.storage.remove(k));
        sessionActions.signedOut();
      } finally {
        signingOut = false;
      }
    },
    onSignOut(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getAccessToken: () => deps.tokenStore.getAccessToken(),
    getRefreshToken: () => deps.tokenStore.getRefreshToken(),
    async refresh() {
      const refreshToken = await deps.tokenStore.getRefreshToken();
      if (!refreshToken) return null;
      const tokens = await deps.refreshTokens(refreshToken);
      if (!tokens) return null;
      await deps.tokenStore.setTokens(tokens);
      return tokens.accessToken;
    },
  };
  return manager;
};

/** Default refresh call: bare axios (no interceptors, so a 401 here cannot loop). */
export const createRefreshTokens =
  (baseURL: string, timeoutMs: number) =>
  async (refreshToken: string): Promise<TokenPair | null> => {
    try {
      const res = await axios.post(
        `${baseURL}/auth/refresh`,
        { refreshToken },
        { timeout: timeoutMs },
      );
      const parsed = TokenPairSchema.safeParse(res.data);
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  };
