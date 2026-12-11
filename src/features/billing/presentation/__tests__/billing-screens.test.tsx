import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import { navigation } from '@/core/navigation';
import { formatMoney } from '@/core/utils';
import { db } from '@/mocks/db';
import {
  createTestContainer,
  HttpResponse,
  http,
  renderWithProviders,
  server,
  setupMockServer,
  signInAs,
} from '@/test';

import { BillScreen } from '../screens/BillScreen';
import { ReceiptScreen } from '../screens/ReceiptScreen';

let mockParams: Record<string, string | undefined> = {};
const mockRouter = { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn() };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useLocalSearchParams: () => mockParams,
  useRouter: () => mockRouter,
}));

// Whole-screen renders with real queries; generous while other suites share the machine.
jest.setTimeout(30_000);

setupMockServer();

const tb = i18n.getFixedT(null, 'billing');
const tc = i18n.getFixedT(null, 'common');
const tv = i18n.getFixedT(null, 'validation');

const signedInContainer = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'waiter');
  return container;
};

let navigate: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  navigate = jest.spyOn(navigation, 'navigate').mockImplementation(() => {});
});

describe('BillScreen (W4)', () => {
  it('opens on the table awaiting payment and collects payment → receipt', async () => {
    const container = await signedInContainer();
    await renderWithProviders(<BillScreen />, { container });

    expect(await screen.findByText(tb('title', { name: 'B03' }))).toBeOnTheScreen();
    expect(screen.getByTestId('bill-table-t3')).toBeSelected();
    expect(await screen.findByTestId('bill-card')).toBeOnTheScreen();

    const confirm = screen.getByTestId('bill-confirm');
    expect(confirm).toBeDisabled();
    expect(screen.getByText(tb('pickMethod'))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('pay-method-cash'));
    const bill = await container.billing.getBill('t3');
    const total = bill.ok ? formatMoney(bill.value.total, 'en') : '';
    expect(screen.getByText(tb('confirm', { amount: total }))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('bill-confirm'));

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/waiter\/bill\/receipt\//)),
    );
    expect(db.tables.find((t) => t.id === 't3')?.status).toBe('FREE');
  });

  it('marks a serving table opened from a link as awaiting payment (G4)', async () => {
    mockParams = { tableId: 't2' };
    const container = await signedInContainer();
    await renderWithProviders(<BillScreen />, { container });

    expect(await screen.findByText(tb('title', { name: 'B02' }))).toBeOnTheScreen();
    await waitFor(() => expect(db.tables.find((t) => t.id === 't2')?.status).toBe('BILLING'));
  });

  it('switches table from the chips and resets the chosen method', async () => {
    const container = await signedInContainer();
    await renderWithProviders(<BillScreen />, { container });
    await screen.findByTestId('bill-card');
    await fireEvent.press(screen.getByTestId('pay-method-card'));

    await fireEvent.press(screen.getByTestId('bill-table-t9'));

    expect(await screen.findByText(tb('title', { name: 'T03' }))).toBeOnTheScreen();
    expect(screen.getByTestId('bill-confirm')).toBeDisabled();
  });

  it('shows an empty state when no table has anything to pay', async () => {
    db.tables.forEach((t) => {
      t.status = 'FREE';
    });
    const container = await signedInContainer();
    await renderWithProviders(<BillScreen />, { container });

    expect(await screen.findByText(tb('noTables'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(tb('backToTables')));
    expect(navigate).toHaveBeenCalledWith('/waiter/tables');
  });

  it('retries when the bill cannot be loaded', async () => {
    server.use(http.get('*/tables/:id/bill', () => HttpResponse.json({}, { status: 503 })));
    const container = await signedInContainer();
    await renderWithProviders(<BillScreen />, { container });

    expect(await screen.findByTestId('bill-lines-error')).toBeOnTheScreen();
    server.resetHandlers();
    await fireEvent.press(screen.getByText(tc('retry')));
    expect(await screen.findByTestId('bill-card')).toBeOnTheScreen();
  });

  it('keeps the bill and explains when the payment fails', async () => {
    server.use(
      http.post('*/payments', () =>
        HttpResponse.json({ code: 'BOOM', message: 'down' }, { status: 500 }),
      ),
    );
    const container = await signedInContainer();
    await renderWithProviders(<BillScreen />, { container });
    await screen.findByTestId('bill-card');
    await fireEvent.press(screen.getByTestId('pay-method-ewallet'));
    await fireEvent.press(screen.getByTestId('bill-confirm'));

    expect(await screen.findByText(i18n.t('server', { ns: 'errors' }))).toBeOnTheScreen();
    expect(navigate).not.toHaveBeenCalled();
    expect(db.tables.find((t) => t.id === 't3')?.status).toBe('BILLING');
  });
});

describe('ReceiptScreen (W5)', () => {
  const paidReceipt = async () => {
    const container = await signedInContainer();
    const bill = await container.billing.getBill('t3');
    if (!bill.ok) throw new Error(bill.error.message);
    const paid = await container.billing.pay(bill.value, 'transfer');
    if (!paid.ok) throw new Error(paid.error.message);
    mockParams = { paymentId: paid.value.paymentId };
    return { container, receipt: paid.value };
  };

  it('shows the invoice and emails it to the guest', async () => {
    const { container, receipt } = await paidReceipt();
    await renderWithProviders(<ReceiptScreen />, { container });

    expect(await screen.findByText(receipt.invoiceNo)).toBeOnTheScreen();
    expect(screen.getByText(tb('methods.transfer'))).toBeOnTheScreen();
    expect(screen.getByTestId('receipt-total')).toHaveTextContent(formatMoney(receipt.total, 'en'));
    expect(screen.getByText(tb('paidSub', { name: 'B03' }))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('receipt-send'));
    await fireEvent.changeText(screen.getByTestId('receipt-email'), 'not-an-email');
    await fireEvent.press(screen.getByTestId('receipt-send-submit'));
    expect(await screen.findByText(tv('email'))).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('receipt-email'), 'guest@example.com');
    await fireEvent.press(screen.getByTestId('receipt-send-submit'));
    expect(await screen.findByText(tb('sent'))).toBeOnTheScreen();
    expect(screen.queryByTestId('receipt-email')).toBeNull();

    await fireEvent.press(screen.getByTestId('receipt-back-to-tables'));
    expect(navigate).toHaveBeenCalledWith('/waiter/tables');
  });

  it('shows an error for an unknown payment', async () => {
    const container = await signedInContainer();
    mockParams = { paymentId: 'missing' };
    await renderWithProviders(<ReceiptScreen />, { container });
    expect(await screen.findByTestId('receipt-error')).toBeOnTheScreen();
  });
});
