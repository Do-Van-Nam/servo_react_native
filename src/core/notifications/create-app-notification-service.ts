import { toast } from '@/design-system';

import { createHttpDeviceRegistrar } from './device-registrar';
import { createNotificationService, type NotificationService } from './notification-service';
import { useSessionStore } from '../auth/session-store';
import { i18n } from '../i18n/language-store';
import { navigation } from '../navigation/navigation-service';

import type { NotificationPlatform } from './platform';
import type { SessionManager } from '../auth/session-manager';
import type { Logger } from '../logger/logger';
import type { HttpClient } from '../network/http-client';
import type { KeyValueStorage } from '../storage/key-value-storage';
import type { QueryClient } from '@tanstack/react-query';

/** Bound to the namespace, resolved in the language active at call time. */
const tn = i18n.getFixedT(null, 'notifications');

/** The app's notification service: real navigation, toasts, query invalidation and i18n labels. */
export const createAppNotificationService = (deps: {
  platform: NotificationPlatform;
  http: HttpClient;
  storage: KeyValueStorage;
  logger: Logger;
  queryClient: QueryClient;
  session: SessionManager;
}): NotificationService => {
  const service = createNotificationService({
    platform: deps.platform,
    registrar: createHttpDeviceRegistrar(deps.http),
    storage: deps.storage,
    logger: deps.logger,
    getRole: () => useSessionStore.getState().user?.role ?? null,
    open: (path) => navigation.open(path),
    invalidate: (roots) =>
      roots.forEach((root) => void deps.queryClient.invalidateQueries({ queryKey: [root] })),
    showInApp: ({ title, body, open }) =>
      toast.show({
        title,
        message: body ?? undefined,
        tone: 'info',
        action: { label: tn('actions.view'), onPress: open },
      }),
    labels: () => ({
      channelDefault: tn('channels.default'),
      channelOrders: tn('channels.orders'),
      actionView: tn('actions.view'),
      actionMarkRead: tn('actions.markRead'),
    }),
  });
  // Runs before the session's tokens are wiped, so the DELETE is still authenticated.
  deps.session.onSignOut(() => service.releaseDevice());
  return service;
};
