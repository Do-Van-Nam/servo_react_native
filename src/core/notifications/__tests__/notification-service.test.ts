import { silentLogger } from '../../logger/logger';
import { createMemoryStorage } from '../../storage/key-value-storage';
import { STORAGE_KEYS } from '../../storage/keys';
import {
  createFakeNotificationPlatform,
  type FakeNotificationPlatformOptions,
} from '../fake-platform';
import {
  createNotificationService,
  NOTIFICATION_ACTIONS,
  type InAppNotice,
} from '../notification-service';

import type { Role } from '../../types/role';
import type { DeviceRegistrar } from '../device-registrar';
import type { IncomingNotification, PushToken } from '../platform';

const notification = (data: unknown, id = 'n1'): IncomingNotification => ({
  id,
  title: 'Bàn B02',
  body: 'Món đã sẵn sàng',
  data,
});

const setup = (options: FakeNotificationPlatformOptions = {}, role: Role | null = 'waiter') => {
  const platform = createFakeNotificationPlatform(options);
  const storage = createMemoryStorage();
  const registrar: jest.Mocked<DeviceRegistrar> = {
    register: jest.fn(async (_token: PushToken, _os: string) => true),
    unregister: jest.fn(async (_token: string) => true),
  };
  const open = jest.fn<void, [string]>();
  const invalidate = jest.fn();
  const notices: InAppNotice[] = [];
  const service = createNotificationService({
    platform,
    registrar,
    storage,
    logger: silentLogger,
    getRole: () => role,
    open,
    invalidate,
    showInApp: (n) => notices.push(n),
    labels: () => ({
      channelDefault: 'General',
      channelOrders: 'Orders',
      actionView: 'View',
      actionMarkRead: 'Mark as read',
    }),
  });
  return { platform, storage, registrar, open, invalidate, notices, service };
};

describe('notification service', () => {
  it('creates channels and the order category with actions on start', async () => {
    const { platform, service } = setup();
    service.start();
    await Promise.resolve();
    expect(platform.channels.map((c) => [c.id, c.importance])).toEqual([
      ['default', 'default'],
      ['orders', 'high'],
    ]);
    expect(platform.categories[0]?.actions.map((a) => [a.id, a.opensApp])).toEqual([
      ['view', true],
      ['markRead', false],
    ]);
  });

  describe('foreground', () => {
    it('shows in-app types as a toast instead of the system banner, and refreshes data', () => {
      const { platform, service, notices, invalidate, open } = setup();
      service.start();
      const n = notification({ type: 'order.ready', orderId: 'o1049', tableId: 't2' });

      expect(platform.presentationFor(n)).toEqual({ banner: false, sound: false });
      platform.emitReceived(n);

      expect(invalidate).toHaveBeenCalledWith(expect.arrayContaining(['orders', 'tables']));
      expect(notices).toHaveLength(1);
      notices[0]?.open();
      expect(open).toHaveBeenCalledWith('/waiter/orders?highlight=o1049');
    });

    it('lets other types use the system banner', () => {
      const { platform, service, notices } = setup();
      service.start();
      const n = notification({ type: 'payment.completed', paymentId: 'p1' });
      expect(platform.presentationFor(n)).toEqual({ banner: true, sound: true });
      platform.emitReceived(n);
      expect(notices).toHaveLength(0);
    });

    it('ignores payloads with an unknown shape', () => {
      const { platform, service, notices, invalidate } = setup();
      service.start();
      platform.emitReceived(notification({ type: 'promo', code: 'X' }));
      expect(notices).toHaveLength(0);
      expect(invalidate).not.toHaveBeenCalled();
    });
  });

  describe('taps', () => {
    it('opens the target screen for a background tap', () => {
      const { platform, service, open } = setup({}, 'chef');
      service.start();
      platform.emitTap({
        notification: notification({ type: 'order.created', orderId: 7, tableId: 't4' }),
        action: 'default',
      });
      expect(open).toHaveBeenCalledWith('/chef/queue?highlight=7');
    });

    it('handles the tap that launched the app (cold start) exactly once', () => {
      const tap = {
        notification: notification({ type: 'table.billRequested', tableId: 't3' }, 'cold'),
        action: 'default',
      };
      const { platform, service, open } = setup({ launchTap: tap });
      service.start();
      platform.emitTap(tap); // the listener may report the same response again
      expect(open).toHaveBeenCalledTimes(1);
      expect(open).toHaveBeenCalledWith('/waiter/bill?tableId=t3');
    });

    it('does not navigate for the "mark as read" action', () => {
      const { platform, service, open } = setup();
      service.start();
      platform.emitTap({
        notification: notification({ type: 'order.ready', orderId: 'o1', tableId: 't1' }),
        action: NOTIFICATION_ACTIONS.markRead,
      });
      expect(open).not.toHaveBeenCalled();
    });

    it('routes by role when several roles receive a type', () => {
      const { platform, service, open } = setup({}, 'manager');
      service.start();
      platform.emitTap({
        notification: notification({ type: 'order.late', orderId: 'o1' }),
        action: 'default',
      });
      expect(open).toHaveBeenCalledWith('/manager/dashboard');
    });

    it('falls back to the role home for an invalid payload', () => {
      const { platform, service, open } = setup({}, 'waiter');
      service.start();
      platform.emitTap({ notification: notification({ nope: true }), action: 'default' });
      expect(open).toHaveBeenCalledWith('/waiter/tables');
    });
  });

  describe('device registration', () => {
    it('registers the token once permission is granted and skips unchanged tokens', async () => {
      const { service, registrar, storage } = setup({ permission: 'granted' });
      await service.syncDevice();
      await service.syncDevice();
      expect(registrar.register).toHaveBeenCalledTimes(1);
      expect(registrar.register).toHaveBeenCalledWith(
        { provider: 'expo', value: 'ExponentPushToken[fake]' },
        'ios',
      );
      expect(storage.getString(STORAGE_KEYS.pushToken)).toBe('ExponentPushToken[fake]');
    });

    it('does nothing without permission or token', async () => {
      const denied = setup({ permission: 'denied' });
      await denied.service.syncDevice();
      expect(denied.registrar.register).not.toHaveBeenCalled();

      const noToken = setup({ permission: 'granted', token: null });
      await noToken.service.syncDevice();
      expect(noToken.registrar.register).not.toHaveBeenCalled();
    });

    it('re-registers when the OS rotates the token', async () => {
      const { platform, service, registrar } = setup({ permission: 'granted' });
      service.start();
      await service.syncDevice();
      platform.token = { provider: 'expo', value: 'ExponentPushToken[rotated]' };
      platform.emitTokenChange();
      await new Promise((r) => setImmediate(r));
      expect(registrar.register).toHaveBeenLastCalledWith(
        { provider: 'expo', value: 'ExponentPushToken[rotated]' },
        'ios',
      );
    });

    it('registers right after the user allows notifications', async () => {
      const { service, registrar } = setup({ permission: 'undetermined' });
      await expect(service.requestPermission()).resolves.toBe('granted');
      expect(registrar.register).toHaveBeenCalledTimes(1);
    });

    it('unregisters and clears the badge on release', async () => {
      const { platform, service, registrar, storage } = setup({ permission: 'granted' });
      await service.syncDevice();
      await service.setBadge(3);
      await service.releaseDevice();
      expect(registrar.unregister).toHaveBeenCalledWith('ExponentPushToken[fake]');
      expect(storage.getString(STORAGE_KEYS.pushToken)).toBeUndefined();
      expect(platform.badge).toBe(0);
    });
  });

  it('shows the permission primer only once and only while undetermined', async () => {
    const { service } = setup({ permission: 'undetermined' });
    await expect(service.shouldShowPrimer()).resolves.toBe(true);
    service.markPrimerShown();
    await expect(service.shouldShowPrimer()).resolves.toBe(false);

    const granted = setup({ permission: 'granted' });
    await expect(granted.service.shouldShowPrimer()).resolves.toBe(false);
  });

  it('schedules and cancels a table reminder on the high-priority channel', async () => {
    const { platform, service } = setup();
    const id = await service.scheduleTableReminder({
      tableId: 't2',
      title: 'Nhắc bàn B02',
      body: 'Bàn đã gọi món hơn 15 phút',
      afterMinutes: 15,
    });
    expect(platform.scheduled).toEqual([
      expect.objectContaining({
        id,
        seconds: 900,
        channelId: 'orders',
        data: { type: 'reminder.table', tableId: 't2' },
      }),
    ]);
    await service.cancelScheduled(id);
    expect(platform.scheduled).toHaveLength(0);
  });
});
