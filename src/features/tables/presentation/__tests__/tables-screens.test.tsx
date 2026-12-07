import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import { navigation } from '@/core/navigation';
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

import { FloorMapScreen } from '../screens/FloorMapScreen';
import { TableFormScreen } from '../screens/TableFormScreen';
import { TablesAdminScreen } from '../screens/TablesAdminScreen';

let mockId: string | undefined;
const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: mockId }),
}));

setupMockServer();

const tt = i18n.getFixedT(null, 'tables');
const tv = i18n.getFixedT(null, 'validation');
const te = i18n.getFixedT(null, 'errors');

let navigate: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  mockId = undefined;
  navigate = jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
});

const signedIn = async (role: 'waiter' | 'manager') => {
  const container = createTestContainer();
  await signInAs(container.infra, role);
  return container;
};

describe('FloorMapScreen (W1)', () => {
  it('shows tables by zone with the status legend and opens ordering on tap', async () => {
    const container = await signedIn('waiter');
    await renderWithProviders(<FloorMapScreen />, { container });

    const tile = await screen.findByTestId('table-t2');
    expect(within(screen.getByTestId('zone-indoor')).getByText('B01')).toBeOnTheScreen();
    expect(within(screen.getByTestId('zone-outdoor')).getByText('T01')).toBeOnTheScreen();
    expect(
      screen.getByText(tt('legend', { label: tt('status.free'), count: 4 })),
    ).toBeOnTheScreen();
    expect(screen.getByText(tt('subtitle', { total: 9, free: 4 }))).toBeOnTheScreen();

    await fireEvent.press(tile);
    expect(navigate).toHaveBeenCalledWith('/waiter/order?tableId=t2');
  });

  it('switches to the list view and remembers it', async () => {
    const container = await signedIn('waiter');
    await renderWithProviders(<FloorMapScreen />, { container });
    await screen.findByTestId('table-t1');

    await fireEvent.press(screen.getByTestId('tables-view-list'));

    expect(screen.queryByTestId('zone-indoor')).toBeNull();
    expect(
      screen.getAllByText(tt('seatLine', { zone: i18n.t('zones.indoor'), count: 2 })),
    ).not.toHaveLength(0);
    expect(container.infra.storage.getString(STORAGE_KEYS.tableView)).toBe('list');
  });

  it('asks for the bill on long-press of a serving table', async () => {
    const container = await signedIn('waiter');
    await renderWithProviders(<FloorMapScreen />, { container });

    await fireEvent(await screen.findByTestId('table-t2'), 'longPress');
    await fireEvent.press(await screen.findByTestId('dialog-confirm'));

    expect(await screen.findByText(tt('requestBillDone', { name: 'B02' }))).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('table-t2')).getByText(tt('status.billing')),
    ).toBeOnTheScreen();
  });

  it('ignores long-press on a free table', async () => {
    const container = await signedIn('waiter');
    await renderWithProviders(<FloorMapScreen />, { container });

    await fireEvent(await screen.findByTestId('table-t1'), 'longPress');
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('shows the empty state', async () => {
    const container = await signedIn('waiter');
    server.use(http.get('*/tables', () => HttpResponse.json({ items: [] })));
    await renderWithProviders(<FloorMapScreen />, { container });
    expect(await screen.findByTestId('tables-empty')).toBeOnTheScreen();
  });

  it('shows an error and recovers on retry', async () => {
    const container = await signedIn('waiter');
    server.use(http.get('*/tables', () => HttpResponse.json({}, { status: 503 })));
    await renderWithProviders(<FloorMapScreen />, { container });

    expect(await screen.findByText(te('server'))).toBeOnTheScreen();
    server.resetHandlers();
    await fireEvent.press(screen.getByText(i18n.t('retry')));
    expect(await screen.findByTestId('table-t1')).toBeOnTheScreen();
  });
});

describe('TablesAdminScreen (M4)', () => {
  it('hides a deleted free table and offers undo', async () => {
    const container = await signedIn('manager');
    await renderWithProviders(<TablesAdminScreen />, { container });

    await fireEvent.press(await screen.findByTestId('delete-table-t1'));

    expect(screen.queryByTestId('admin-table-t1')).toBeNull();
    expect(
      screen.getByText(i18n.t('deleted', { name: i18n.t('tableName', { name: 'B01' }) })),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('toast-action'));
    expect(screen.getByTestId('admin-table-t1')).toBeOnTheScreen();
  });

  it('refuses to delete a table in service', async () => {
    const container = await signedIn('manager');
    await renderWithProviders(<TablesAdminScreen />, { container });

    await fireEvent.press(await screen.findByTestId('delete-table-t2'));

    expect(screen.getByText(tt('admin.cannotDeleteBusy'))).toBeOnTheScreen();
    expect(screen.getByTestId('admin-table-t2')).toBeOnTheScreen();
  });

  it('opens the form to add or edit', async () => {
    const container = await signedIn('manager');
    await renderWithProviders(<TablesAdminScreen />, { container });

    await fireEvent.press(await screen.findByTestId('edit-table-t3'));
    expect(navigate).toHaveBeenLastCalledWith('/manager/tables/form?id=t3');
    await fireEvent.press(screen.getByTestId('add-table'));
    expect(navigate).toHaveBeenLastCalledWith('/manager/tables/form');
  });
});

describe('TableFormScreen (M5)', () => {
  it('validates, then adds a table', async () => {
    const container = await signedIn('manager');
    await renderWithProviders(<TableFormScreen />, { container });

    expect(screen.getByText(tt('admin.addTitle'))).toBeOnTheScreen();
    expect(screen.getByTestId('form-save')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('table-seats'), '99');
    await fireEvent.press(screen.getByTestId('form-save'));
    expect(await screen.findByText(tv('required'))).toBeOnTheScreen();
    expect(screen.getByText(tv('seats'))).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('table-name'), 'V01');
    await fireEvent.changeText(screen.getByTestId('table-seats'), '8');
    await fireEvent.press(screen.getByTestId('table-zone-vip'));
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(screen.getByText(i18n.t('added'))).toBeOnTheScreen();
    const list = await container.tables.list();
    expect(list.ok && list.value.find((t) => t.name === 'V01')).toMatchObject({
      seats: 8,
      zone: 'vip',
    });
  });

  it('shows a duplicate table number under the field', async () => {
    const container = await signedIn('manager');
    await renderWithProviders(<TableFormScreen />, { container });

    await fireEvent.changeText(screen.getByTestId('table-name'), 'B02');
    await fireEvent.changeText(screen.getByTestId('table-seats'), '4');
    await fireEvent.press(screen.getByTestId('form-save'));

    expect(await screen.findByText(tv('duplicateTable'))).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('edits an existing table, saving only after a change', async () => {
    mockId = 't4';
    const container = await signedIn('manager');
    await renderWithProviders(<TableFormScreen />, { container });

    expect(await screen.findByText(tt('admin.editTitle'))).toBeOnTheScreen();
    expect(screen.getByTestId('table-name')).toHaveProp('value', 'B04');
    expect(screen.getByTestId('form-save')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('table-seats'), '10');
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(screen.getByText(i18n.t('savedChanges'))).toBeOnTheScreen();
  });

  it('explains when the table no longer exists', async () => {
    mockId = 'gone';
    const container = await signedIn('manager');
    await renderWithProviders(<TableFormScreen />, { container });
    expect(await screen.findByTestId('table-form-missing')).toBeOnTheScreen();
  });
});
