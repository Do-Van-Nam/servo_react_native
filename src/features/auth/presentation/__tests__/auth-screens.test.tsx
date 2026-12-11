import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '@/core/auth';
import { i18n } from '@/core/i18n';
import { navigation } from '@/core/navigation';
import {
  DEMO_PINS,
  HttpResponse,
  http,
  renderWithProviders,
  server,
  setupMockServer,
} from '@/test';

import { PinScreen } from '../screens/PinScreen';
import { RoleSelectScreen } from '../screens/RoleSelectScreen';

import type * as ReactNative from 'react-native';

let mockRole: string | undefined = 'waiter';
const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ role: mockRole }),
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual<typeof ReactNative>('react-native');
    return <Text testID="redirect">{href}</Text>;
  },
}));

setupMockServer();

const ta = i18n.getFixedT(null, 'auth');
const te = i18n.getFixedT(null, 'errors');

const typePin = async (pin: string) => {
  for (const digit of pin) await fireEvent.press(screen.getByTestId(`pin-key-${digit}`));
};

beforeEach(() => {
  jest.clearAllMocks();
  mockRole = 'waiter';
});

describe('RoleSelectScreen', () => {
  it('lists the three roles and opens the PIN pad for the one picked', async () => {
    const navigate = jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
    await renderWithProviders(<RoleSelectScreen />);

    expect(screen.getByText(ta('pickRole'))).toBeOnTheScreen();
    expect(screen.getByText('WT')).toBeOnTheScreen();
    expect(screen.getByText('CF')).toBeOnTheScreen();
    expect(screen.getByText('MG')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('role-chef'));
    expect(navigate).toHaveBeenCalledWith('/login/pin?role=chef');
  });
});

describe('PinScreen', () => {
  it('signs in once four correct digits are entered', async () => {
    await renderWithProviders(<PinScreen />);
    expect(screen.getByText(i18n.t('roles.waiter'))).toBeOnTheScreen();

    await typePin(DEMO_PINS.waiter);

    await waitFor(() => expect(useSessionStore.getState().status).toBe('signedIn'));
    expect(useSessionStore.getState().user?.role).toBe('waiter');
  });

  it('erases the last digit with backspace', async () => {
    await renderWithProviders(<PinScreen />);
    await typePin('12');
    await fireEvent.press(screen.getByTestId('pin-key-del'));
    expect(screen.getByLabelText(ta('pinProgress', { count: 1 }))).toBeOnTheScreen();
  });

  it('shows a wrong PIN and lets the user type again', async () => {
    await renderWithProviders(<PinScreen />);
    await typePin('9999');

    expect(await screen.findByText(ta('pinInvalid'))).toBeOnTheScreen();
    expect(useSessionStore.getState().status).not.toBe('signedIn');

    await fireEvent.press(screen.getByTestId('pin-key-1'));
    expect(screen.queryByText(ta('pinInvalid'))).toBeNull();
    expect(screen.getByLabelText(ta('pinProgress', { count: 1 }))).toBeOnTheScreen();
  });

  it('locks the pad with a countdown when the role is locked', async () => {
    server.use(
      http.post('*/auth/pin-login', () =>
        HttpResponse.json(
          {
            type: 'urn:servo:problem:rate-limited',
            title: 'Too Many Requests',
            status: 429,
            code: 'RATE_LIMITED',
          },
          { status: 429, headers: { 'Retry-After': '25' } },
        ),
      ),
    );
    await renderWithProviders(<PinScreen />);
    await typePin('1111');

    expect(await screen.findByText(ta('locked', { seconds: 25 }))).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('pin-key-2'));
    expect(screen.getByLabelText(ta('pinProgress', { count: 0 }))).toBeOnTheScreen();
  });

  it('explains a network failure', async () => {
    server.use(http.post('*/auth/pin-login', () => HttpResponse.error()));
    await renderWithProviders(<PinScreen />);
    await typePin(DEMO_PINS.waiter);

    expect(await screen.findByText(te('network'))).toBeOnTheScreen();
  });

  it('goes back to the role list', async () => {
    await renderWithProviders(<PinScreen />);
    await fireEvent.press(screen.getByTestId('pin-other-role'));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('redirects to the role list for an unknown role', async () => {
    mockRole = 'boss';
    await renderWithProviders(<PinScreen />);
    expect(screen.getByTestId('redirect')).toHaveTextContent('/login');
  });
});
