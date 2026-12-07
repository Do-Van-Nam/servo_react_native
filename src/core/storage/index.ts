import { createMemoryStorage, type KeyValueStorage } from './key-value-storage';
import { createMmkvStorage } from './mmkv-storage';

export * from './key-value-storage';
export * from './keys';
export * from './secure-storage';
export * from './zustand-storage';

/**
 * App-wide preference storage. MMKV in the app, in-memory under Jest (no native module).
 * Infrastructure singletons live here; feature code receives storage through DI.
 */
export const appStorage: KeyValueStorage =
  process.env.NODE_ENV === 'test' ? createMemoryStorage() : createMmkvStorage('servo');
