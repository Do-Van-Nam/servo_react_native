import { createMMKV } from 'react-native-mmkv';

import type { KeyValueStorage } from './key-value-storage';

export const createMmkvStorage = (id: string): KeyValueStorage => {
  const mmkv = createMMKV({ id });
  return {
    getString: (k) => mmkv.getString(k),
    setString: (k, v) => mmkv.set(k, v),
    remove: (k) => void mmkv.remove(k),
    clearAll: () => mmkv.clearAll(),
  };
};
