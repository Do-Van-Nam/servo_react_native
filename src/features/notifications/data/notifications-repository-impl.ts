import { mapResult } from '@/core/types';

import { toNotificationPrefs, withPushPrefs } from './notification-prefs-dto';

import type { NotificationsRepository } from '../domain';
import type { NotificationsApi } from './notifications-api';

export const createNotificationsRepository = (api: NotificationsApi): NotificationsRepository => ({
  getPrefs: async () => mapResult(await api.getPrefs(), toNotificationPrefs),
  /** PUT replaces the whole matrix: read it first so the email / in-app choices survive. */
  async savePrefs(prefs) {
    const current = await api.getPrefs();
    if (!current.ok) return current;
    return mapResult(await api.putPrefs(withPushPrefs(current.value, prefs)), toNotificationPrefs);
  },
});
