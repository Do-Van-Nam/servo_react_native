import { mapResult } from '@/core/types';

import { toNotificationPrefs, toNotificationPrefsDto } from './notification-prefs-dto';

import type { NotificationsRepository } from '../domain';
import type { NotificationsApi } from './notifications-api';

export const createNotificationsRepository = (api: NotificationsApi): NotificationsRepository => ({
  getPrefs: async () => mapResult(await api.getPrefs(), toNotificationPrefs),
  savePrefs: async (prefs) =>
    mapResult(await api.putPrefs(toNotificationPrefsDto(prefs)), toNotificationPrefs),
});
