import type { AppError, Result } from '@/core/types';

import { withPref, type NotificationPrefKey, type NotificationPrefs } from './notification-prefs';

import type { NotificationsRepository } from './notifications-repository';

export interface NotificationPrefsUseCases {
  getPrefs(): Promise<Result<NotificationPrefs, AppError>>;
  /** Turns one type on/off, keeping the others as they are. */
  setPref(
    current: NotificationPrefs,
    key: NotificationPrefKey,
    enabled: boolean,
  ): Promise<Result<NotificationPrefs, AppError>>;
}

export const createNotificationPrefsUseCases = (
  repository: NotificationsRepository,
): NotificationPrefsUseCases => ({
  getPrefs: () => repository.getPrefs(),
  setPref: (current, key, enabled) => repository.savePrefs(withPref(current, key, enabled)),
});
