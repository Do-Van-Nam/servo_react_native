import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import { useOverlayStore } from '@/design-system';
import {
  createTestContainer,
  HttpResponse,
  http,
  renderWithProviders,
  server,
  setupMockServer,
  signInAs,
} from '@/test';

import { KitchenQueueScreen } from '../screens/KitchenQueueScreen';
import { ReadyOrdersScreen } from '../screens/ReadyOrdersScreen';

let mockParams: Record<string, string | undefined> = {};
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useIsFocused: () => true,
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, replace: jest.fn() }),
}));

jest.setTimeout(30_000);
setupMockServer();

const tk = i18n.getFixedT(null, 'kitchen');

beforeEach(() => {
  mockParams = {};
  useOverlayStore.setState({ toast: null });
});

const chef = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'chef');
  return container;
};

describe('KitchenQueueScreen (C1, phone)', () => {
  it('filters by status and accepts a pending ticket optimistically', async () => {
    await renderWithProviders(<KitchenQueueScreen />, { container: await chef() });

    await screen.findByTestId('kitchen-order-o1043');
    expect(
      screen.getByText(tk('subtitle', { pending: 1, cooking: 1, ready: 1 })),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('kitchen-order-o1042')).toBeNull();

    await fireEvent.press(screen.getByTestId('kitchen-accept-o1043'));

    expect(screen.queryByTestId('kitchen-order-o1043')).toBeNull();
    expect(screen.getByTestId('kitchen-empty-pending')).toBeOnTheScreen();
    await waitFor(() =>
      expect(useOverlayStore.getState().toast?.title).toBe(tk('accepted', { number: '#1043' })),
    );

    await fireEvent.press(screen.getByTestId('kitchen-filter-cooking'));
    const cooking = screen.getByTestId('kitchen-column-cooking');
    expect(within(cooking).getByTestId('kitchen-order-o1042')).toBeOnTheScreen();
    expect(within(cooking).getByTestId('kitchen-order-o1043')).toBeOnTheScreen();
  });

  it('completes a cooking ticket', async () => {
    mockParams = { highlight: 'o1042' };
    await renderWithProviders(<KitchenQueueScreen />, { container: await chef() });
    // The highlighted ticket opens its own column.
    await fireEvent.press(await screen.findByTestId('kitchen-complete-o1042'));
    await waitFor(() =>
      expect(useOverlayStore.getState().toast?.title).toBe(tk('completed', { number: '#1042' })),
    );
    await fireEvent.press(screen.getByTestId('kitchen-filter-ready'));
    expect(screen.getByTestId('kitchen-order-o1042')).toBeOnTheScreen();
  });

  it('flags tickets past the late threshold from the kitchen settings', async () => {
    server.use(
      http.get('*/settings/kitchen', () => HttpResponse.json({ lateThresholdMinutes: 10 })),
    );
    mockParams = { highlight: 'o1042' };
    await renderWithProviders(<KitchenQueueScreen />, { container: await chef() });
    expect(await screen.findByTestId('kitchen-late-o1042')).toBeOnTheScreen();
    expect(screen.getByText(tk('late'))).toBeOnTheScreen();
  });

  it('has no late badge under the default threshold', async () => {
    mockParams = { highlight: 'o1042' };
    await renderWithProviders(<KitchenQueueScreen />, { container: await chef() });
    await screen.findByTestId('kitchen-order-o1042');
    expect(screen.queryByTestId('kitchen-late-o1042')).toBeNull();
  });

  it('shows an error with retry', async () => {
    server.use(http.get('*/orders', () => HttpResponse.json({ items: 'nope' })));
    await renderWithProviders(<KitchenQueueScreen />, { container: await chef() });
    expect(await screen.findByTestId('kitchen-error')).toBeOnTheScreen();
  });
});

describe('ReadyOrdersScreen (C2)', () => {
  it('lists ready tickets read-only', async () => {
    await renderWithProviders(<ReadyOrdersScreen />, { container: await chef() });
    const card = await screen.findByTestId('kitchen-order-o1044');
    expect(within(card).getByText(tk('notified'))).toBeOnTheScreen();
    expect(screen.getByText(tk('readySubtitle', { count: 1 }))).toBeOnTheScreen();
    expect(screen.queryByTestId('kitchen-order-o1043')).toBeNull();
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it('shows the empty state', async () => {
    server.use(http.get('*/orders', () => HttpResponse.json({ items: [], nextCursor: null })));
    await renderWithProviders(<ReadyOrdersScreen />, { container: await chef() });
    expect(await screen.findByTestId('ready-empty')).toBeOnTheScreen();
  });
});
