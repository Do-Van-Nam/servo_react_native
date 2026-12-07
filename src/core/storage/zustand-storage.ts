import type { KeyValueStorage } from './key-value-storage';
import type { StateStorage } from 'zustand/middleware';

/** Adapter for zustand `persist` (synchronous, MMKV-backed). */
export const toZustandStorage = (storage: KeyValueStorage): StateStorage => ({
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => storage.setString(name, value),
  removeItem: (name) => storage.remove(name),
});
