import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import { createFakeNotificationPlatform } from '@/core/notifications';
import { STORAGE_KEYS } from '@/core/storage';
import {
  createTestContainer,
  HttpResponse,
  http,
  renderWithProviders,
  server,
  setupMockServer,
  signInAs,
} from '@/test';

import { NotificationPermissionScreen } from '../screens/NotificationPermissionScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';

const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
}));

setupMockServer();

beforeEach(() => jest.clearAllMocks());

const tn = i18n.getFixedT(null, 'notifications');

describe('NotificationSettingsScreen', () => {
  it('lists the types for the role and saves a change', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'chef');
    await renderWithProviders(<NotificationSettingsScreen />, { container });

    const late = await screen.findByTestId('pref-orderLate');
    expect(screen.getByTestId('pref-orderCreated')).toBeOnTheScreen();
    expect(screen.queryByTestId('pref-reservationCreated')).toBeNull();

    await fireEvent(late, 'valueChange', false);

    await waitFor(() =>
      expect(container.infra.queryClient.getQueryData(['notificationPrefs'])).toMatchObject({
        orderLate: false,
      }),
    );
    const saved = await container.notifications.prefs.getPrefs();
    expect(saved.ok && saved.value.orderLate).toBe(false);
  });

  it('puts the switch back and explains when saving fails', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'waiter');
    server.use(
      http.put('*/me/notification-prefs', () =>
        HttpResponse.json({ code: 'BOOM', message: 'boom' }, { status: 500 }),
      ),
    );
    await renderWithProviders(<NotificationSettingsScreen />, { container });

    const ready = await screen.findByTestId('pref-orderReady');
    await fireEvent(ready, 'valueChange', false);

    expect(await screen.findByText(i18n.t('server', { ns: 'errors' }))).toBeOnTheScreen();
    expect(screen.getByTestId('pref-orderReady')).toHaveProp('value', true);
  });

  it('shows an error with retry when preferences cannot be loaded', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'manager');
    server.use(http.get('*/me/notification-prefs', () => HttpResponse.json({}, { status: 503 })));
    await renderWithProviders(<NotificationSettingsScreen />, { container });

    expect(await screen.findByText(i18n.t('server', { ns: 'errors' }))).toBeOnTheScreen();
    server.resetHandlers();
    await fireEvent.press(screen.getByText(i18n.t('retry')));
    expect(await screen.findByTestId('pref-reservationCreated')).toBeOnTheScreen();
  });

  it('asks for the OS permission from the status row', async () => {
    const platform = createFakeNotificationPlatform({ permission: 'undetermined' });
    const container = createTestContainer({ notificationPlatform: platform });
    await signInAs(container.infra, 'waiter');
    await renderWithProviders(<NotificationSettingsScreen />, { container });

    await fireEvent.press(await screen.findByTestId('settings-allow'));

    expect(await screen.findAllByText(tn('permissionOn'))).not.toHaveLength(0);
    expect(screen.queryByTestId('settings-allow')).toBeNull();
  });
});

describe('NotificationPermissionScreen', () => {
  it('requests permission, registers the device and closes', async () => {
    const platform = createFakeNotificationPlatform({ permission: 'undetermined' });
    const container = createTestContainer({ notificationPlatform: platform });
    await signInAs(container.infra, 'waiter');
    await renderWithProviders(<NotificationPermissionScreen />, { container });

    expect(container.infra.storage.getString(STORAGE_KEYS.notificationPrimerShown)).toBe('1');

    await fireEvent.press(screen.getByTestId('permission-allow'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(await screen.findByText(tn('enabled'))).toBeOnTheScreen();
    expect(container.infra.storage.getString(STORAGE_KEYS.pushToken)).toBe(
      'ExponentPushToken[fake]',
    );
  });

  it('sends the user to Settings once permission was refused', async () => {
    const platform = createFakeNotificationPlatform({ permission: 'denied' });
    const container = createTestContainer({ notificationPlatform: platform });
    await renderWithProviders(<NotificationPermissionScreen />, { container });

    expect(await screen.findByText(tn('deniedTitle'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('permission-open-settings'));
    expect(platform.settingsOpened).toBe(1);
  });

  it('can be dismissed', async () => {
    await renderWithProviders(<NotificationPermissionScreen />);
    await fireEvent.press(screen.getByTestId('permission-later'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
