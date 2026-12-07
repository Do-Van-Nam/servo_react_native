import { QUERY_ROOTS } from '@/core/query';

export const notificationKeys = {
  prefs: () => [QUERY_ROOTS.notificationPrefs] as const,
};
