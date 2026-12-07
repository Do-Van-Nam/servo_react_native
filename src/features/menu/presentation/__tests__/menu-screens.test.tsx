import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';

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

import { DishFormScreen } from '../screens/DishFormScreen';
import { MenuAdminScreen } from '../screens/MenuAdminScreen';

let mockParams: { id?: string } = {};
const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

setupMockServer();

// The first render loads the screen tree and FlashList; give slow CI machines room.
jest.setTimeout(30_000);

const tm = i18n.getFixedT(null, 'menu');
const te = i18n.getFixedT(null, 'errors');
const tv = i18n.getFixedT(null, 'validation');

const renderAsManager = async (ui: React.ReactElement) => {
  const container = createTestContainer();
  await signInAs(container.infra, 'manager');
  await renderWithProviders(ui, { container });
  return container;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
});

describe('MenuAdminScreen', () => {
  it('shows the first category with counts in the header and switches category', async () => {
    await renderAsManager(<MenuAdminScreen />);

    expect(await screen.findByTestId('dish-d101')).toBeOnTheScreen();
    expect(screen.getByText(tm('admin.subtitle', { total: 15, soldOut: 2 }))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('menu-category-mains'));
    expect(await screen.findByTestId('dish-d201')).toBeOnTheScreen();
    expect(screen.queryByTestId('dish-d101')).toBeNull();
  });

  it('toggles stock right away and keeps it once saved', async () => {
    const container = await renderAsManager(<MenuAdminScreen />);
    const toggle = await screen.findByTestId('dish-stock-d101');
    expect(within(toggle).getByText(tm('inStock'))).toBeOnTheScreen();

    await fireEvent.press(toggle);
    expect(
      within(screen.getByTestId('dish-stock-d101')).getByText(tm('soldOut')),
    ).toBeOnTheScreen();
    await waitFor(async () => {
      const saved = await container.menu.getDish('d101');
      expect(saved.ok && saved.value.inStock).toBe(false);
    });
  });

  it('rolls the stock toggle back and explains when saving fails', async () => {
    server.use(http.patch('*/dishes/:id/stock', () => HttpResponse.json({}, { status: 500 })));
    await renderAsManager(<MenuAdminScreen />);
    await fireEvent.press(await screen.findByTestId('dish-stock-d101'));

    expect(await screen.findByText(te('server'))).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('dish-stock-d101')).getByText(tm('inStock')),
    ).toBeOnTheScreen();
  });

  it('hides a deleted dish and brings it back on undo', async () => {
    await renderAsManager(<MenuAdminScreen />);
    await fireEvent.press(await screen.findByTestId('dish-delete-d102'));
    expect(screen.queryByTestId('dish-d102')).toBeNull();

    await act(async () => useOverlayStore.getState().toast?.action?.onPress());
    expect(screen.getByTestId('dish-d102')).toBeOnTheScreen();
  });

  it('opens the form for a new and an existing dish', async () => {
    await renderAsManager(<MenuAdminScreen />);
    await fireEvent.press(await screen.findByTestId('dish-edit-d101'));
    await fireEvent.press(screen.getByTestId('menu-add'));
    expect(navigation.navigate).toHaveBeenNthCalledWith(1, '/manager/menu/form?id=d101');
    expect(navigation.navigate).toHaveBeenNthCalledWith(2, '/manager/menu/form');
  });

  it('shows an empty category with an add action', async () => {
    server.use(
      http.get('*/dishes', () => HttpResponse.json({ items: [], page: 1, limit: 20, total: 0 })),
    );
    await renderAsManager(<MenuAdminScreen />);
    expect(await screen.findByText(tm('emptyCategory'))).toBeOnTheScreen();
  });

  it('shows an error with retry', async () => {
    server.use(http.get('*/categories', () => HttpResponse.json({}, { status: 503 })));
    await renderAsManager(<MenuAdminScreen />);
    expect(await screen.findByTestId('menu-error')).toBeOnTheScreen();

    server.resetHandlers();
    await fireEvent.press(screen.getByText(i18n.t('retry')));
    expect(await screen.findByTestId('dish-d101')).toBeOnTheScreen();
  });
});

describe('DishFormScreen', () => {
  it('validates, then adds a dish and closes', async () => {
    const container = await renderAsManager(<DishFormScreen />);
    expect(screen.getByText(tm('admin.addTitle'))).toBeOnTheScreen();
    expect(screen.getByTestId('form-save')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('dish-price'), '0');
    await fireEvent.press(screen.getByTestId('form-save'));
    expect(await screen.findByText(tv('required'))).toBeOnTheScreen();
    expect(screen.getByText(tv('price'))).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('dish-name-vi'), 'Gỏi cuốn');
    await fireEvent.changeText(screen.getByTestId('dish-price'), '55.000');
    await fireEvent.press(await screen.findByTestId('dish-category-starters'));
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(useOverlayStore.getState().toast?.title).toBe(i18n.t('added'));
    const page = await container.menu.getDishes({ categoryId: 'starters' }, 1);
    expect(page.ok && page.value.items.some((d) => d.nameVi === 'Gỏi cuốn')).toBe(true);
  });

  it('loads an existing dish and saves a change', async () => {
    mockParams = { id: 'd201' };
    const container = await renderAsManager(<DishFormScreen />);

    const price = await screen.findByTestId('dish-price');
    expect(price).toHaveProp('value', '185000');
    await fireEvent.changeText(price, '190000');
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(useOverlayStore.getState().toast?.title).toBe(i18n.t('savedChanges'));
    const saved = await container.menu.getDish('d201');
    expect(saved.ok && saved.value.price).toBe(190_000);
  });
});
