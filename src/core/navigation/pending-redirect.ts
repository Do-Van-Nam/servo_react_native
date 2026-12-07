import { STORAGE_KEYS } from '../storage/keys';

import type { KeyValueStorage } from '../storage/key-value-storage';

/**
 * Where to go after sign-in: a deep link or notification that arrived without a session.
 * Stored in MMKV so it survives the app being killed on the login screen; user-scoped, so
 * sign-out wipes it.
 */
export const createPendingRedirect = (storage: KeyValueStorage) => ({
  save: (path: string) => storage.setString(STORAGE_KEYS.pendingRedirect, path),
  peek: () => storage.getString(STORAGE_KEYS.pendingRedirect) ?? null,
  take: () => {
    const path = storage.getString(STORAGE_KEYS.pendingRedirect) ?? null;
    storage.remove(STORAGE_KEYS.pendingRedirect);
    return path;
  },
  clear: () => storage.remove(STORAGE_KEYS.pendingRedirect),
});

export type PendingRedirect = ReturnType<typeof createPendingRedirect>;
