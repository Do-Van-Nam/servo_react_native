import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '@/core/auth';
import { i18n } from '@/core/i18n';
import { navigation } from '@/core/navigation';
import { appStorage, STORAGE_KEYS } from '@/core/storage';
import { DEFAULT_THEME_PREFERENCE, setThemePreference } from '@/design-system';
import {
  createTestContainer,
  HttpResponse,
  http,
  renderWithProviders,
  server,
  setupMockServer,
  signInAs,
} from '@/test';

import { AccountScreen } from '../screens/AccountScreen';

const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
}));

setupMockServer();

const ta = i18n.getFixedT(null, 'account');

const renderSignedIn = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'waiter');
  await renderWithProviders(<AccountScreen />, { container });
  return container;
};

beforeEach(() => jest.clearAllMocks());
afterEach(() => setThemePreference(DEFAULT_THEME_PREFERENCE));

describe('AccountScreen', () => {
  it('shows who is signed in with role and shift', async () => {
    await renderSignedIn();
    expect(screen.getByText('Nguyễn Thị Linh')).toBeOnTheScreen();
    const shift = ta('shift', { shift: i18n.t('shifts.afternoon'), hours: '14:00–22:00' });
    expect(screen.getByText(`${i18n.t('roles.waiter')} · ${shift}`)).toBeOnTheScreen();
    expect(screen.getByTestId('account-version')).toBeOnTheScreen();
  });

  it('switches the theme and remembers it', async () => {
    await renderSignedIn();
    await fireEvent.press(screen.getByTestId('account-theme-light'));
    expect(appStorage.getString(STORAGE_KEYS.themePreference)).toBe('light');
    expect(screen.getByTestId('account-theme-light')).toBeSelected();
  });

  it('closes the sheet before opening notification settings', async () => {
    const navigate = jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
    await renderSignedIn();
    await fireEvent.press(screen.getByTestId('account-notifications'));
    expect(mockRouter.back).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/notifications/settings');
  });

  it('signs out after confirmation and tells the server', async () => {
    let loggedOut = false;
    server.use(
      http.post('*/auth/logout', () => {
        loggedOut = true;
        return HttpResponse.json({ ok: true });
      }),
    );
    await renderSignedIn();

    await fireEvent.press(screen.getByTestId('account-logout'));
    expect(screen.getByText(ta('logoutConfirm'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('dialog-confirm'));

    await waitFor(() => expect(useSessionStore.getState().status).toBe('signedOut'));
    expect(loggedOut).toBe(true);
  });

  it('stays signed in when the confirmation is cancelled', async () => {
    await renderSignedIn();
    await fireEvent.press(screen.getByTestId('account-logout'));
    await fireEvent.press(screen.getByTestId('dialog-cancel'));
    expect(useSessionStore.getState().status).toBe('signedIn');
  });
});
