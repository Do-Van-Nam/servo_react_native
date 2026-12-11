import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import { navigation } from '@/core/navigation';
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

import { OrderScreen } from '../screens/OrderScreen';
import { OrderStatusScreen } from '../screens/OrderStatusScreen';
import { cartActions, useCartStore } from '../store/cart-store';

let mockParams: Record<string, string | undefined> = {};
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useIsFocused: () => true,
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, replace: jest.fn() }),
}));

jest.setTimeout(30_000);
setupMockServer();

const to = i18n.getFixedT(null, 'orders');
const tc = i18n.getFixedT(null, 'common');

let navigate: jest.SpyInstance;
beforeEach(() => {
  mockParams = {};
  cartActions.reset();
  useOverlayStore.setState({ toast: null });
  navigate = jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
});
afterEach(() => {
  navigate.mockRestore();
  cartActions.reset();
});

const waiter = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'waiter');
  return container;
};

const toastTitle = () => useOverlayStore.getState().toast?.title;

describe('OrderScreen (W2)', () => {
  it('asks for a table when none was chosen and opens the floor map', async () => {
    await renderWithProviders(<OrderScreen />, { container: await waiter() });
    await screen.findByText(to('noTable'));
    await fireEvent.press(screen.getByText(to('noTableAction')));
    expect(navigate).toHaveBeenCalledWith('/waiter/tables');
  });

  it('reopens the last table when the tab is opened without one (G5)', async () => {
    cartActions.setLastTable('t2');
    await renderWithProviders(<OrderScreen />, { container: await waiter() });
    expect(await screen.findByText(to('orderTitle', { name: 'B02' }))).toBeOnTheScreen();
  });

  it('adds dishes, shows the cart bar and refuses sold-out dishes', async () => {
    mockParams = { tableId: 't1' };
    await renderWithProviders(<OrderScreen />, { container: await waiter() });

    await screen.findByTestId('dish-d101');
    expect(useCartStore.getState().lastTableId).toBe('t1');
    expect(screen.queryByTestId('cart-bar')).toBeNull();

    await fireEvent.press(screen.getByTestId('dish-add-d101'));
    await fireEvent.press(screen.getByTestId('dish-add-d101'));
    expect(within(screen.getByTestId('dish-add-d101')).getByText('2')).toBeOnTheScreen();
    expect(screen.getByTestId('cart-bar')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('dish-add-d103'));
    expect(toastTitle()).toBe(to('outOfStock'));
    expect(useCartStore.getState().carts.t1).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('category-mains'));
    expect(await screen.findByTestId('dish-d201')).toBeOnTheScreen();
  });

  it('edits the cart in the sheet and sends it to the kitchen', async () => {
    mockParams = { tableId: 't1' };
    await renderWithProviders(<OrderScreen />, { container: await waiter() });
    await screen.findByTestId('dish-d101');
    await fireEvent.press(screen.getByTestId('dish-add-d101'));
    await fireEvent.press(screen.getByTestId('dish-add-d102'));

    await fireEvent.press(screen.getByTestId('cart-bar'));
    expect(screen.getByText(to('cart'))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('cart-inc-d101'));
    expect(screen.getByTestId('cart-qty-d101')).toHaveTextContent('2');
    await fireEvent.press(screen.getByTestId('cart-dec-d102'));
    expect(screen.queryByTestId('cart-line-d102')).toBeNull();
    await fireEvent.press(screen.getByTestId('cart-note-d101-notSpicy'));
    expect(useCartStore.getState().carts.t1?.[0]?.notes).toEqual(['notSpicy']);

    await fireEvent.press(screen.getByTestId('cart-send'));

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/waiter/orders?highlight=o1047'));
    expect(toastTitle()).toBe(to('sent', { number: '#1047' }));
    expect(useCartStore.getState().carts.t1).toBeUndefined();
  });

  it('shows the empty cart when the last line is removed', async () => {
    mockParams = { tableId: 't1' };
    await renderWithProviders(<OrderScreen />, { container: await waiter() });
    await screen.findByTestId('dish-d101');
    await fireEvent.press(screen.getByTestId('dish-add-d101'));
    await fireEvent.press(screen.getByTestId('cart-bar'));
    await fireEvent.press(screen.getByTestId('cart-dec-d101'));
    expect(screen.getByTestId('cart-empty')).toBeOnTheScreen();
    expect(screen.getByTestId('cart-send')).toBeDisabled();
  });

  it('shows an error with retry when the menu fails to load', async () => {
    mockParams = { tableId: 't1' };
    server.use(http.get('*/categories', () => HttpResponse.json({ nope: true })));
    await renderWithProviders(<OrderScreen />, { container: await waiter() });
    expect(await screen.findByTestId('order-error')).toBeOnTheScreen();
  });
});

describe('OrderStatusScreen (W3)', () => {
  it('lists active orders and serves a ready one optimistically', async () => {
    mockParams = { highlight: 'o1044' };
    await renderWithProviders(<OrderStatusScreen />, { container: await waiter() });

    await screen.findByTestId('order-o1044');
    expect(screen.getByText(to('statusSubtitle', { count: 3 }))).toBeOnTheScreen();
    expect(screen.getByText(tc('tableName', { name: 'B02' }))).toBeOnTheScreen();
    expect(screen.getByText(to('notePrefix', { notes: to('notes.notSpicy') }))).toBeOnTheScreen();
    expect(screen.queryByTestId('order-serve-o1042')).toBeNull();

    await fireEvent.press(screen.getByTestId('order-serve-o1044'));

    expect(screen.queryByTestId('order-o1044')).toBeNull();
    await waitFor(() => expect(toastTitle()).toBe(to('served')));
  });

  it('rolls back when serving fails', async () => {
    server.use(
      http.post('*/orders/:id/serve', () =>
        HttpResponse.json(
          { title: 'Conflict', status: 409, code: 'ORDER_INVALID_TRANSITION' },
          { status: 409 },
        ),
      ),
    );
    await renderWithProviders(<OrderStatusScreen />, { container: await waiter() });
    await fireEvent.press(await screen.findByTestId('order-serve-o1044'));
    await waitFor(() => expect(useOverlayStore.getState().toast?.tone).toBe('error'));
    expect(await screen.findByTestId('order-o1044')).toBeOnTheScreen();
  });

  it('shows the empty state', async () => {
    server.use(http.get('*/orders', () => HttpResponse.json({ items: [], nextCursor: null })));
    await renderWithProviders(<OrderStatusScreen />, { container: await waiter() });
    expect(await screen.findByTestId('orders-empty')).toBeOnTheScreen();
  });

  it('shows an error with retry', async () => {
    server.use(http.get('*/orders', () => HttpResponse.json({ items: 'nope' })));
    await renderWithProviders(<OrderStatusScreen />, { container: await waiter() });
    expect(await screen.findByTestId('orders-error')).toBeOnTheScreen();
  });
});

describe('cart store', () => {
  it('keeps one cart per table and clears everything on sign-out', async () => {
    const container = await waiter();
    const dish = { id: 'd1', nameVi: 'Phở', nameEn: 'Pho', price: 1 };
    cartActions.add('t1', dish);
    cartActions.add('t2', dish);
    cartActions.setLastTable('t2');
    expect(Object.keys(useCartStore.getState().carts)).toEqual(['t1', 't2']);

    await container.infra.session.signOut();

    expect(useCartStore.getState()).toMatchObject({ carts: {}, lastTableId: null });
  });
});
