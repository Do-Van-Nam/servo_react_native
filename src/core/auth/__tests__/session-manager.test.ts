import { silentLogger } from '../../logger/logger';
import { createMemoryStorage } from '../../storage/key-value-storage';
import { STORAGE_KEYS } from '../../storage/keys';
import { createMemorySecureStorage } from '../../storage/secure-storage';
import { createSessionManager } from '../session-manager';
import { useSessionStore } from '../session-store';
import { createTokenStore } from '../token-store';

import type { SessionUser } from '../session-user';

const user: SessionUser = {
  id: 's1',
  name: 'Nguyễn Thị Linh',
  role: 'waiter',
  shift: 'afternoon',
  shiftHours: '14:00–22:00',
};

const setup = (refreshResult: { accessToken: string; refreshToken: string } | null = null) => {
  const secure = createMemorySecureStorage();
  const storage = createMemoryStorage();
  const tokenStore = createTokenStore(secure);
  const refreshTokens = jest.fn(async () => refreshResult);
  const manager = createSessionManager({
    tokenStore,
    storage,
    logger: silentLogger,
    refreshTokens,
  });
  return { manager, tokenStore, storage, secure, refreshTokens };
};

beforeEach(() => useSessionStore.setState({ status: 'restoring', user: null }));

describe('session manager', () => {
  it('restores nothing on a fresh install', async () => {
    const { manager } = setup();
    await expect(manager.restore()).resolves.toBeNull();
    expect(useSessionStore.getState().status).toBe('signedOut');
  });

  it('signs in, persists and restores the session', async () => {
    const { manager, secure, storage } = setup();
    await manager.signIn({ accessToken: 'a', refreshToken: 'r' }, user);
    expect(useSessionStore.getState()).toEqual({ status: 'signedIn', user });

    const restored = createSessionManager({
      tokenStore: createTokenStore(secure),
      storage,
      logger: silentLogger,
      refreshTokens: jest.fn(),
    });
    useSessionStore.setState({ status: 'restoring', user: null });
    await expect(restored.restore()).resolves.toEqual(user);
    await expect(restored.getAccessToken()).resolves.toBe('a');
  });

  it('refreshes and stores new tokens', async () => {
    const { manager, refreshTokens } = setup({ accessToken: 'a2', refreshToken: 'r2' });
    await manager.signIn({ accessToken: 'a', refreshToken: 'r' }, user);
    await expect(manager.refresh()).resolves.toBe('a2');
    expect(refreshTokens).toHaveBeenCalledWith('r');
    await expect(manager.getAccessToken()).resolves.toBe('a2');
  });

  it('returns null when refresh is rejected', async () => {
    const { manager } = setup(null);
    await manager.signIn({ accessToken: 'a', refreshToken: 'r' }, user);
    await expect(manager.refresh()).resolves.toBeNull();
  });

  it('runs sign-out hooks, wipes tokens and user-scoped data', async () => {
    const { manager, storage } = setup();
    const hook = jest.fn();
    manager.onSignOut(hook);
    await manager.signIn({ accessToken: 'a', refreshToken: 'r' }, user);
    storage.setString(STORAGE_KEYS.cart, '{}');
    storage.setString(STORAGE_KEYS.language, 'en');

    await manager.signOut();

    expect(hook).toHaveBeenCalledTimes(1);
    await expect(manager.getAccessToken()).resolves.toBeNull();
    expect(storage.getString(STORAGE_KEYS.cart)).toBeUndefined();
    expect(storage.getString(STORAGE_KEYS.language)).toBe('en');
    expect(useSessionStore.getState().status).toBe('signedOut');
  });
});
