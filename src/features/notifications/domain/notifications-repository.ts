import type { AppError, Result } from '@/core/types';

import type { NotificationPrefs } from './notification-prefs';

export interface NotificationsRepository {
  getPrefs(): Promise<Result<NotificationPrefs, AppError>>;
  savePrefs(prefs: NotificationPrefs): Promise<Result<NotificationPrefs, AppError>>;
}
