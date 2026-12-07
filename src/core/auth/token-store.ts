import { SessionUserSchema, type SessionUser, type TokenPair } from './session-user';
import { SECURE_KEYS } from '../storage/keys';

import type { SecureStorage } from '../storage/secure-storage';

export interface StoredSession {
  tokens: TokenPair;
  user: SessionUser;
}

/** Tokens + user in SecureStore, with an in-memory copy so every request does not hit the keychain. */
export interface TokenStore {
  load(): Promise<StoredSession | null>;
  save(session: StoredSession): Promise<void>;
  setTokens(tokens: TokenPair): Promise<void>;
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  clear(): Promise<void>;
}

export const createTokenStore = (secure: SecureStorage): TokenStore => {
  let cache: TokenPair | null = null;

  const readTokens = async (): Promise<TokenPair | null> => {
    if (cache) return cache;
    const [accessToken, refreshToken] = await Promise.all([
      secure.get(SECURE_KEYS.accessToken),
      secure.get(SECURE_KEYS.refreshToken),
    ]);
    cache = accessToken && refreshToken ? { accessToken, refreshToken } : null;
    return cache;
  };

  const setTokens = async (tokens: TokenPair) => {
    cache = tokens;
    await Promise.all([
      secure.set(SECURE_KEYS.accessToken, tokens.accessToken),
      secure.set(SECURE_KEYS.refreshToken, tokens.refreshToken),
    ]);
  };

  return {
    async load() {
      const [tokens, rawUser] = await Promise.all([readTokens(), secure.get(SECURE_KEYS.user)]);
      if (!tokens || !rawUser) return null;
      try {
        const user = SessionUserSchema.safeParse(JSON.parse(rawUser));
        return user.success ? { tokens, user: user.data } : null;
      } catch {
        return null;
      }
    },
    async save({ tokens, user }) {
      await Promise.all([setTokens(tokens), secure.set(SECURE_KEYS.user, JSON.stringify(user))]);
    },
    setTokens,
    getAccessToken: async () => (await readTokens())?.accessToken ?? null,
    getRefreshToken: async () => (await readTokens())?.refreshToken ?? null,
    async clear() {
      cache = null;
      await Promise.all(Object.values(SECURE_KEYS).map((k) => secure.remove(k)));
    },
  };
};
