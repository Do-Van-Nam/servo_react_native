import * as SecureStore from 'expo-secure-store';

/** Async storage backed by Keychain / Keystore. Use for tokens and other secrets only. */
export interface SecureStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export const createSecureStorage = (): SecureStorage => ({
  get: (k) => SecureStore.getItemAsync(k),
  set: (k, v) =>
    SecureStore.setItemAsync(k, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
  remove: (k) => SecureStore.deleteItemAsync(k),
});

export const createMemorySecureStorage = (): SecureStorage => {
  const map = new Map<string, string>();
  return {
    get: async (k) => map.get(k) ?? null,
    set: async (k, v) => void map.set(k, v),
    remove: async (k) => void map.delete(k),
  };
};
