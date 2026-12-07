import type { Infrastructure } from '@/core/di';

import { createNotificationsApi } from './data/notifications-api';
import { createNotificationsRepository } from './data/notifications-repository-impl';
import { createNotificationPrefsUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createNotificationsModule = (infra: Infrastructure) => ({
  prefs: createNotificationPrefsUseCases(
    createNotificationsRepository(createNotificationsApi(infra.http)),
  ),
});

export type NotificationsModule = ReturnType<typeof createNotificationsModule>;
