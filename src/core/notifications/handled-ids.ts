import { readJson, writeJson } from '../storage/key-value-storage';
import { STORAGE_KEYS } from '../storage/keys';

import type { KeyValueStorage } from '../storage/key-value-storage';

const MAX_IDS = 50;

/**
 * Remembers recently handled notification ids so a tap is acted on once, even when both the
 * launch response and the response listener report it (cold start) or the app restarts.
 */
export const createHandledIds = (storage: KeyValueStorage) => {
  const read = (): string[] => {
    const ids = readJson<unknown>(storage, STORAGE_KEYS.handledNotificationIds);
    return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [];
  };
  return {
    /** True the first time an id is seen. */
    claim(id: string): boolean {
      const ids = read();
      if (ids.includes(id)) return false;
      writeJson(storage, STORAGE_KEYS.handledNotificationIds, [...ids, id].slice(-MAX_IDS));
      return true;
    },
  };
};
