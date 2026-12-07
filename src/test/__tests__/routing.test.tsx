import path from 'node:path';

import { act, renderRouter, screen } from 'expo-router/testing-library';

import type * as Auth from '@/core/auth';
import { pendingRedirect } from '@/core/navigation';
import type * as Notifications from '@/core/notifications';

import { HttpResponse, http, server, setupMockServer } from '../index';

import type * as TestInfra from '../infrastructure';

// expo-router's testing mocks swap Reanimated for the official mock, which cannot load in this
// Jest setup (docs/DECISIONS.md D8). Keep our Reanimated mock; reproduce only the linking stub.
jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('expo-linking', () => ({
  ...jest.requireActual<object>('expo-linking'),
  createURL: (p: string) => `servo://${p}`,
  resolveScheme: () => 'servo',
  addEventListener: () => ({ remove: () => {} }),
}));

// The first test loads (and transforms) the whole route tree; slow on a busy machine.
jest.setTimeout(90_000);

const APP_DIR = path.resolve(__dirname, '../../app');

let mockRestoredUser: Auth.SessionUser | null = null;
/** OS notification permission; `undetermined` makes the app show the primer after sign-in. */
let mockPermission: Notifications.PermissionState = 'granted';

jest.mock('@/core/di', () => ({
  createInfrastructure: () => {
    const { createTestInfrastructure } = jest.requireActual<typeof TestInfra>('../infrastructure');
    const { createFakeNotificationPlatform } =
      jest.requireActual<typeof Notifications>('@/core/notifications');
    const infra = createTestInfrastructure({
      notificationPlatform: createFakeNotificationPlatform({ permission: mockPermission }),
    });
    const { sessionActions } = jest.requireActual<typeof Auth>('@/core/auth');
    infra.session.restore = async () => {
      if (mockRestoredUser) sessionActions.signedIn(mockRestoredUser);
      else sessionActions.signedOut();
      return mockRestoredUser;
    };
    return infra;
  },
}));

const waiter: Auth.SessionUser = {
  id: 's1',
  name: 'Nguyễn Thị Linh',
  role: 'waiter',
  shift: 'afternoon',
  shiftHours: '14:00–22:00',
};

const renderApp = async (initialUrl: string) => {
  const result = await renderRouter(APP_DIR, { initialUrl });
  // Let the session restore settle and the guards redirect.
  await act(async () => {});
  return result;
};

// Screens behind the guards fetch on mount and sign-in registers the push device. The restored
// mock session has no real tokens, so answer every request with an empty list: no network, no 401.
setupMockServer();

beforeEach(() => {
  server.use(http.all('*', () => HttpResponse.json({ items: [] })));
  mockRestoredUser = null;
  mockPermission = 'granted';
  pendingRedirect.clear();
});

describe('routing guards', () => {
  it('sends a signed-out user to login', async () => {
    const app = await renderApp('/');
    expect(app.getPathname()).toBe('/login');
  });

  it('sends a signed-out user away from protected screens', async () => {
    const app = await renderApp('/waiter/orders');
    expect(app.getPathname()).toBe('/login');
  });

  it('lands a signed-in waiter on the floor map with the waiter tabs', async () => {
    mockRestoredUser = waiter;
    const app = await renderApp('/');
    expect(app.getPathname()).toBe('/waiter/tables');
    expect(screen.getByTestId('tab-orders')).toBeOnTheScreen();
    expect(screen.queryByTestId('tab-dashboard')).toBeNull();
  });

  it('keeps a waiter out of manager screens', async () => {
    mockRestoredUser = waiter;
    const app = await renderApp('/manager/staff');
    expect(app.getPathname()).toBe('/waiter/tables');
  });

  it('follows a remembered deep link after sign-in when the role allows it', async () => {
    pendingRedirect.save('/waiter/bill?tableId=t3');
    mockRestoredUser = waiter;
    const app = await renderApp('/');
    expect(app.getPathname()).toBe('/waiter/bill');
    expect(app.getSearchParams()).toEqual({ tableId: 't3' });
    expect(pendingRedirect.peek()).toBeNull();
  });

  it('shows the notification primer once after sign-in while permission is undetermined', async () => {
    mockRestoredUser = waiter;
    mockPermission = 'undetermined';
    const app = await renderApp('/');
    expect(app.getPathname()).toBe('/notifications/permission');
    expect(screen.getByTestId('notification-permission')).toBeOnTheScreen();
  });

  it('shows the 404 screen for unknown paths', async () => {
    await renderApp('/does-not-exist');
    expect(screen.getByTestId('not-found')).toBeOnTheScreen();
  });
});
