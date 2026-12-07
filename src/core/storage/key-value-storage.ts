/** Synchronous key-value storage for preferences and caches (not for secrets). */
export interface KeyValueStorage {
  getString(key: string): string | undefined;
  setString(key: string, value: string): void;
  remove(key: string): void;
  clearAll(): void;
}

export const createMemoryStorage = (): KeyValueStorage => {
  const map = new Map<string, string>();
  return {
    getString: (k) => map.get(k),
    setString: (k, v) => void map.set(k, v),
    remove: (k) => void map.delete(k),
    clearAll: () => map.clear(),
  };
};

/** JSON helpers on top of any KeyValueStorage. Corrupt values are treated as missing. */
export const readJson = <T>(storage: KeyValueStorage, key: string): T | undefined => {
  const raw = storage.getString(key);
  if (raw === undefined) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    storage.remove(key);
    return undefined;
  }
};

export const writeJson = (storage: KeyValueStorage, key: string, value: unknown): void =>
  storage.setString(key, JSON.stringify(value));
