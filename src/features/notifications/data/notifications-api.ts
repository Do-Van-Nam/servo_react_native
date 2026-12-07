import type { HttpClient } from '@/core/network';

import { NotificationPrefsDtoSchema, type NotificationPrefsDto } from './notification-prefs-dto';

/** Remote data source: raw endpoints, DTOs in and out. */
export const createNotificationsApi = (http: HttpClient) => ({
  getPrefs: () => http.get('/me/notification-prefs', { schema: NotificationPrefsDtoSchema }),
  putPrefs: (dto: NotificationPrefsDto) =>
    http.put('/me/notification-prefs', dto, { schema: NotificationPrefsDtoSchema }),
});

export type NotificationsApi = ReturnType<typeof createNotificationsApi>;
