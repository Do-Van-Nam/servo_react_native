import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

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

import { StaffFormScreen } from '../screens/StaffFormScreen';
import { StaffListScreen } from '../screens/StaffListScreen';

let mockParams: { id?: string } = {};
const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

setupMockServer();

const ts = i18n.getFixedT(null, 'staff');
const tv = i18n.getFixedT(null, 'validation');
const te = i18n.getFixedT(null, 'errors');

const asManager = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'manager');
  return container;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

describe('StaffListScreen', () => {
  it('lists staff with roles and hides Delete on the signed-in account', async () => {
    const container = await asManager();
    await renderWithProviders(<StaffListScreen />, { container });

    expect(await screen.findByTestId('staff-s1')).toBeOnTheScreen();
    expect(screen.getByText('Nguyễn Thị Linh')).toBeOnTheScreen();
    expect(screen.getByText(/0903 118 274/)).toBeOnTheScreen();
    expect(screen.getByTestId('staff-delete-s1')).toBeOnTheScreen();
    expect(screen.queryByTestId('staff-delete-s5')).toBeNull();
    expect(screen.getByText(new RegExp(ts('you')))).toBeOnTheScreen();
  });

  it('opens the form to add or edit', async () => {
    const navigate = jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
    const container = await asManager();
    await renderWithProviders(<StaffListScreen />, { container });

    await fireEvent.press(await screen.findByTestId('staff-edit-s1'));
    expect(navigate).toHaveBeenCalledWith('/manager/staff/form?id=s1');
    await fireEvent.press(screen.getByTestId('staff-add'));
    expect(navigate).toHaveBeenLastCalledWith('/manager/staff/form');
  });

  it('hides a deleted row right away and brings it back on undo', async () => {
    const container = await asManager();
    await renderWithProviders(<StaffListScreen />, { container });

    await fireEvent.press(await screen.findByTestId('staff-delete-s1'));
    expect(screen.queryByTestId('staff-s1')).toBeNull();
    expect(screen.getByText(i18n.t('deleted', { name: 'Nguyễn Thị Linh' }))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('toast-action'));
    expect(screen.getByTestId('staff-s1')).toBeOnTheScreen();
  });

  it('shows an error with retry when the list cannot load', async () => {
    const container = await asManager();
    server.use(http.get('*/staff', () => HttpResponse.json({}, { status: 503 })));
    await renderWithProviders(<StaffListScreen />, { container });

    expect(await screen.findByText(te('server'))).toBeOnTheScreen();
    server.resetHandlers();
    await fireEvent.press(screen.getByText(i18n.t('retry')));
    expect(await screen.findByTestId('staff-s1')).toBeOnTheScreen();
  });

  it('shows the empty state', async () => {
    const container = await asManager();
    server.use(http.get('*/staff', () => HttpResponse.json({ items: [], nextCursor: null })));
    await renderWithProviders(<StaffListScreen />, { container });
    expect(await screen.findByText(ts('empty'))).toBeOnTheScreen();
  });
});

describe('StaffFormScreen', () => {
  it('validates, then creates a staff member and closes', async () => {
    const container = await asManager();
    await renderWithProviders(<StaffFormScreen />, { container });

    expect(screen.getByText(ts('addTitle'))).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('staff-name'), 'Phạm Minh Châu');
    await fireEvent.changeText(screen.getByTestId('staff-email'), 'chau@');
    await fireEvent.changeText(screen.getByTestId('staff-phone'), '0911');
    await fireEvent.press(screen.getByTestId('form-save'));
    expect(await screen.findByText(tv('phone'))).toBeOnTheScreen();
    expect(screen.getByText(tv('email'))).toBeOnTheScreen();
    expect(screen.getByText(tv('pin'))).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('staff-email'), 'Chau@Servo.vn');
    await fireEvent.changeText(screen.getByTestId('staff-phone'), '0911 222 333');
    await fireEvent.changeText(screen.getByTestId('staff-pin'), '5678');
    await fireEvent.press(screen.getByTestId('staff-role-chef'));
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(useOverlayStore.getState().toast?.title).toBe(i18n.t('added'));
    const list = await container.staff.list(1);
    expect(list.ok && list.value.items.find((s) => s.phone === '0911222333')?.role).toBe('chef');
  });

  it('edits an existing staff member without asking for a PIN', async () => {
    mockParams = { id: 's1' };
    const container = await asManager();
    await renderWithProviders(<StaffFormScreen />, { container });

    const name = await screen.findByTestId('staff-name');
    expect(name).toHaveProp('value', 'Nguyễn Thị Linh');
    expect(screen.queryByTestId('staff-pin')).toBeNull();
    expect(screen.getByTestId('form-save')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('staff-shift-evening'));
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(useOverlayStore.getState().toast?.title).toBe(i18n.t('savedChanges'));
    const saved = await container.staff.get('s1');
    expect(saved.ok && saved.value.shift).toBe('evening');
  });

  it('puts backend field errors under the field', async () => {
    mockParams = { id: 's1' };
    const container = await asManager();
    server.use(
      http.patch('*/staff/:id', () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Conflict',
            status: 409,
            code: 'EMAIL_TAKEN',
            detail: 'Email already in use',
          },
          { status: 409 },
        ),
      ),
    );
    await renderWithProviders(<StaffFormScreen />, { container });

    await fireEvent.changeText(await screen.findByTestId('staff-email'), 'khoa@servo.vn');
    await act(async () => fireEvent.press(screen.getByTestId('form-save')));

    expect(await screen.findByText(ts('duplicateEmail'))).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('explains a missing staff member', async () => {
    mockParams = { id: 'nope' };
    const container = await asManager();
    await renderWithProviders(<StaffFormScreen />, { container });
    expect(await screen.findByText(ts('notFound'))).toBeOnTheScreen();
  });
});
