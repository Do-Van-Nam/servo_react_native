import { z } from 'zod';

import type { NotificationPrefs } from '../domain';

/** `GET/PUT /me/notification-prefs` body. */
export const NotificationPrefsDtoSchema = z.object({
  orderReady: z.boolean(),
  orderCreated: z.boolean(),
  orderLate: z.boolean(),
  payment: z.boolean(),
});
export type NotificationPrefsDto = z.infer<typeof NotificationPrefsDtoSchema>;

export const toNotificationPrefs = (dto: NotificationPrefsDto): NotificationPrefs => ({
  orderReady: dto.orderReady,
  orderCreated: dto.orderCreated,
  orderLate: dto.orderLate,
  payment: dto.payment,
});

export const toNotificationPrefsDto = (prefs: NotificationPrefs): NotificationPrefsDto => ({
  orderReady: prefs.orderReady,
  orderCreated: prefs.orderCreated,
  orderLate: prefs.orderLate,
  payment: prefs.payment,
});
