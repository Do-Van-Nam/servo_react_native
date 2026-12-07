import { createHandledIds } from './handled-ids';
import {
  IN_APP_TYPES,
  parsePayload,
  routeForPayload,
  staleRootsForPayload,
  type NotificationPayload,
} from './payload';
import { STORAGE_KEYS } from '../storage/keys';

import type { DeviceRegistrar } from './device-registrar';
import type {
  CategorySpec,
  ChannelSpec,
  IncomingNotification,
  NotificationPlatform,
  NotificationTap,
  PermissionState,
} from './platform';
import type { Logger } from '../logger/logger';
import type { QueryRoot } from '../query/keys';
import type { KeyValueStorage } from '../storage/key-value-storage';
import type { Role } from '../types/role';

export const NOTIFICATION_CHANNELS = { default: 'default', orders: 'orders' } as const;
export const NOTIFICATION_CATEGORIES = { order: 'order' } as const;
export const NOTIFICATION_ACTIONS = { view: 'view', markRead: 'markRead' } as const;
/** `actionIdentifier` of a plain tap on the notification body. */
export const DEFAULT_TAP_ACTION = 'default';

export interface NotificationLabels {
  channelDefault: string;
  channelOrders: string;
  actionView: string;
  actionMarkRead: string;
}

export interface InAppNotice {
  title: string;
  body: string | null;
  open: () => void;
}

export interface NotificationServiceDeps {
  platform: NotificationPlatform;
  registrar: DeviceRegistrar;
  storage: KeyValueStorage;
  logger: Logger;
  /** Current signed-in role (routes differ per role). */
  getRole: () => Role | null;
  /** Session- and role-aware navigation (core/navigation `navigation.open`). */
  open: (path: string) => void;
  invalidate: (roots: readonly QueryRoot[]) => void;
  showInApp: (notice: InAppNotice) => void;
  labels: () => NotificationLabels;
}

export interface TableReminder {
  tableId: string;
  title: string;
  body: string;
  afterMinutes: number;
}

export interface NotificationService {
  /** Wires OS listeners and handles a cold-start tap. Returns a cleanup function. */
  start(): () => void;
  /** (Re)creates channels and categories with labels in the current language. */
  configure(): Promise<void>;
  getPermission(): Promise<PermissionState>;
  /** Shows the OS prompt; registers the device when granted. */
  requestPermission(): Promise<PermissionState>;
  openSettings(): Promise<void>;
  /** Registers this device's push token for the signed-in user (no-op if unchanged / not allowed). */
  syncDevice(): Promise<void>;
  /** Unregisters the device (call before the session's tokens are cleared). */
  releaseDevice(): Promise<void>;
  shouldShowPrimer(): Promise<boolean>;
  markPrimerShown(): void;
  setBadge(count: number): Promise<void>;
  scheduleTableReminder(reminder: TableReminder): Promise<string>;
  cancelScheduled(id: string): Promise<void>;
}

export const createNotificationService = (deps: NotificationServiceDeps): NotificationService => {
  const { platform, storage, logger } = deps;
  const handled = createHandledIds(storage);

  const payloadOf = (n: IncomingNotification): NotificationPayload | null => {
    const payload = parsePayload(n.data);
    if (!payload) logger.warn('[notifications] ignoring payload with unknown shape', n.data);
    return payload;
  };

  const onReceived = (n: IncomingNotification) => {
    const payload = payloadOf(n);
    if (!payload) return;
    const roots = staleRootsForPayload(payload);
    if (roots.length) deps.invalidate(roots);
    if (IN_APP_TYPES.has(payload.type)) {
      deps.showInApp({
        title: n.title ?? '',
        body: n.body,
        open: () => deps.open(routeForPayload(payload, deps.getRole())),
      });
    }
  };

  const onTap = ({ notification, action }: NotificationTap) => {
    if (!handled.claim(`${notification.id}:${action}`)) return;
    if (action === NOTIFICATION_ACTIONS.markRead) return;
    const payload = payloadOf(notification);
    if (payload) deps.invalidate(staleRootsForPayload(payload));
    deps.open(routeForPayload(payload, deps.getRole()));
  };

  const service: NotificationService = {
    start() {
      platform.setPresentation((n) => {
        const payload = parsePayload(n.data);
        // In-app types are shown as a toast by `onReceived` instead of the system banner.
        const inApp = payload ? IN_APP_TYPES.has(payload.type) : false;
        return { banner: !inApp, sound: !inApp };
      });
      const subs = [
        platform.onReceived(onReceived),
        platform.onTap(onTap),
        platform.onTokenChange(() => {
          storage.remove(STORAGE_KEYS.pushToken);
          void service.syncDevice();
        }),
      ];
      const launch = platform.getLaunchTap();
      if (launch) onTap(launch);
      void service.configure();
      return () => subs.forEach((unsubscribe) => unsubscribe());
    },

    async configure() {
      const l = deps.labels();
      const channels: ChannelSpec[] = [
        { id: NOTIFICATION_CHANNELS.default, name: l.channelDefault, importance: 'default' },
        { id: NOTIFICATION_CHANNELS.orders, name: l.channelOrders, importance: 'high' },
      ];
      const categories: CategorySpec[] = [
        {
          id: NOTIFICATION_CATEGORIES.order,
          actions: [
            { id: NOTIFICATION_ACTIONS.view, title: l.actionView, opensApp: true },
            { id: NOTIFICATION_ACTIONS.markRead, title: l.actionMarkRead, opensApp: false },
          ],
        },
      ];
      try {
        await platform.configure(channels, categories);
      } catch (error) {
        logger.warn('[notifications] configure failed', error);
      }
    },

    getPermission: () => platform.getPermission(),

    async requestPermission() {
      const state = await platform.requestPermission();
      if (state === 'granted') await service.syncDevice();
      return state;
    },

    openSettings: () => platform.openSettings(),

    async syncDevice() {
      if ((await platform.getPermission()) !== 'granted') return;
      const token = await platform.getToken();
      if (!token) return;
      if (storage.getString(STORAGE_KEYS.pushToken) === token.value) return;
      if (await deps.registrar.register(token, platform.os)) {
        storage.setString(STORAGE_KEYS.pushToken, token.value);
      } else {
        logger.warn('[notifications] device registration failed; retrying on next launch');
      }
    },

    async releaseDevice() {
      const token = storage.getString(STORAGE_KEYS.pushToken);
      if (!token) return;
      storage.remove(STORAGE_KEYS.pushToken);
      await deps.registrar.unregister(token);
      await platform.setBadge(0);
    },

    async shouldShowPrimer() {
      if (storage.getString(STORAGE_KEYS.notificationPrimerShown)) return false;
      return (await platform.getPermission()) === 'undetermined';
    },

    markPrimerShown: () => storage.setString(STORAGE_KEYS.notificationPrimerShown, '1'),

    setBadge: (count) => platform.setBadge(count),

    scheduleTableReminder: ({ tableId, title, body, afterMinutes }) =>
      platform.schedule({
        title,
        body,
        data: { type: 'reminder.table', tableId },
        seconds: Math.max(1, Math.round(afterMinutes * 60)),
        channelId: NOTIFICATION_CHANNELS.orders,
      }),

    cancelScheduled: (id) => platform.cancel(id),
  };
  return service;
};
