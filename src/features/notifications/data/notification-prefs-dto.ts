import { z } from 'zod';

import {
  NOTIFICATION_PREF_KEYS,
  type NotificationPrefKey,
  type NotificationPrefs,
} from '../domain';

const API_TYPES = [
  'ORDER_CREATED',
  'ORDER_READY',
  'ORDER_LATE',
  'TABLE_CALL_STAFF',
  'TABLE_BILL_REQUESTED',
  'RESERVATION_CREATED',
  'ACCOUNT_SECURITY',
] as const;
type ApiType = (typeof API_TYPES)[number];

const TYPE_BY_KEY: Readonly<Record<NotificationPrefKey, ApiType>> = {
  orderReady: 'ORDER_READY',
  orderCreated: 'ORDER_CREATED',
  orderLate: 'ORDER_LATE',
  callStaff: 'TABLE_CALL_STAFF',
  billRequested: 'TABLE_BILL_REQUESTED',
  reservationCreated: 'RESERVATION_CREATED',
};

const ChannelsSchema = z.object({ IN_APP: z.boolean(), EMAIL: z.boolean(), PUSH: z.boolean() });

/**
 * `GET/PUT /me/notification-prefs`: the full type × channel matrix. The app's switches are the
 * PUSH channel; the other channels are kept as they are (they are edited on the web).
 */
export const NotificationPrefsDtoSchema = z.object({
  items: z.array(z.object({ type: z.enum(API_TYPES), channels: ChannelsSchema })),
});
export type NotificationPrefsDto = z.infer<typeof NotificationPrefsDtoSchema>;

const pushOf = (dto: NotificationPrefsDto, type: ApiType): boolean =>
  dto.items.find((i) => i.type === type)?.channels.PUSH ?? false;

export const toNotificationPrefs = (dto: NotificationPrefsDto): NotificationPrefs =>
  Object.fromEntries(
    NOTIFICATION_PREF_KEYS.map((key) => [key, pushOf(dto, TYPE_BY_KEY[key])]),
  ) as NotificationPrefs;

/** `current` with the PUSH channel of every app-managed type set from `prefs`. */
export const withPushPrefs = (
  current: NotificationPrefsDto,
  prefs: NotificationPrefs,
): NotificationPrefsDto => {
  const pushByType = new Map(NOTIFICATION_PREF_KEYS.map((key) => [TYPE_BY_KEY[key], prefs[key]]));
  return {
    items: current.items.map((item) => {
      const push = pushByType.get(item.type);
      return push === undefined ? item : { ...item, channels: { ...item.channels, PUSH: push } };
    }),
  };
};
