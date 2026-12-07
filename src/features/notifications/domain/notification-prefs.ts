import type { Role } from '@/core/types';

/** Server-side opt-ins per notification type (the backend only sends what is enabled). */
export const NOTIFICATION_PREF_KEYS = [
  'orderReady',
  'orderCreated',
  'orderLate',
  'payment',
] as const;
export type NotificationPrefKey = (typeof NOTIFICATION_PREF_KEYS)[number];
export type NotificationPrefs = Readonly<Record<NotificationPrefKey, boolean>>;

const KEYS_BY_ROLE: Readonly<Record<Role, readonly NotificationPrefKey[]>> = {
  waiter: ['orderReady'],
  chef: ['orderCreated', 'orderLate'],
  manager: ['orderLate', 'payment'],
};

/** Only the types a role can actually receive are shown in settings. */
export const prefKeysForRole = (role: Role): readonly NotificationPrefKey[] => KEYS_BY_ROLE[role];

export const withPref = (
  prefs: NotificationPrefs,
  key: NotificationPrefKey,
  enabled: boolean,
): NotificationPrefs => ({ ...prefs, [key]: enabled });
