import type { Role } from '@/core/types';

/** Server-side push opt-ins per notification type (the backend only sends what is enabled). */
export const NOTIFICATION_PREF_KEYS = [
  'orderReady',
  'orderCreated',
  'orderLate',
  'callStaff',
  'billRequested',
  'reservationCreated',
] as const;
export type NotificationPrefKey = (typeof NOTIFICATION_PREF_KEYS)[number];
export type NotificationPrefs = Readonly<Record<NotificationPrefKey, boolean>>;

/** Mirrors who the backend notifies of each type. */
const KEYS_BY_ROLE: Readonly<Record<Role, readonly NotificationPrefKey[]>> = {
  waiter: ['orderReady', 'callStaff', 'billRequested'],
  chef: ['orderCreated', 'orderLate'],
  manager: ['orderCreated', 'orderLate', 'billRequested', 'reservationCreated'],
};

/** Only the types a role can actually receive are shown in settings. */
export const prefKeysForRole = (role: Role): readonly NotificationPrefKey[] => KEYS_BY_ROLE[role];

export const withPref = (
  prefs: NotificationPrefs,
  key: NotificationPrefKey,
  enabled: boolean,
): NotificationPrefs => ({ ...prefs, [key]: enabled });
