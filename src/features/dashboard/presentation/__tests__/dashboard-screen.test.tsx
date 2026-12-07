import { fireEvent, screen, within } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import {
  createTestContainer,
  HttpResponse,
  http,
  renderWithProviders,
  server,
  setupMockServer,
  signInAs,
} from '@/test';

import { DashboardScreen } from '../screens/DashboardScreen';

setupMockServer();

const td = i18n.getFixedT(null, 'dashboard');
const te = i18n.getFixedT(null, 'errors');

const renderAsManager = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'manager');
  await renderWithProviders(<DashboardScreen />, { container });
  return container;
};

describe('DashboardScreen', () => {
  it('greets the manager and shows today’s numbers', async () => {
    await renderAsManager();

    expect(await screen.findByTestId('stat-revenue')).toBeOnTheScreen();
    expect(screen.getByText(td('greeting', { name: 'Hà' }))).toBeOnTheScreen();
    expect(screen.getByText(td('revenueDelta', { pct: 12 }))).toBeOnTheScreen();
    expect(screen.getByTestId('stat-tables')).toBeOnTheScreen();
    expect(screen.getByTestId('table-status-free')).toBeOnTheScreen();
    expect(await screen.findByTestId('top-dish-1')).toBeOnTheScreen();
    expect(within(screen.getByTestId('dashboard-revenue')).getByText('11h')).toBeOnTheScreen();
  });

  it('names best sellers in the current language', async () => {
    await i18n.changeLanguage('en');
    try {
      await renderAsManager();
      expect(await screen.findByText('Shaking beef')).toBeOnTheScreen();
    } finally {
      await i18n.changeLanguage('vi');
    }
  });

  it('shows a falling revenue in red wording', async () => {
    server.use(
      http.get('*/dashboard/summary', () =>
        HttpResponse.json({
          revenueToday: 1_000_000,
          revenueDeltaPct: -8,
          orderCount: 4,
          avgPerOrder: 250_000,
          tablesTotal: 4,
          tablesFree: 4,
          tablesServing: 0,
          tablesBilling: 0,
          ticketsInKitchen: 0,
          readyCount: 0,
        }),
      ),
    );
    await renderAsManager();
    expect(await screen.findByText(td('revenueDeltaDown', { pct: 8 }))).toBeOnTheScreen();
  });

  it('offers a retry when the summary fails, then recovers', async () => {
    server.use(http.get('*/dashboard/summary', () => HttpResponse.json({}, { status: 503 })));
    await renderAsManager();

    expect(await screen.findByTestId('dashboard-error')).toBeOnTheScreen();
    expect(screen.getByText(te('server'))).toBeOnTheScreen();

    server.resetHandlers();
    await fireEvent.press(screen.getByText(i18n.t('retry')));
    expect(await screen.findByTestId('stat-revenue')).toBeOnTheScreen();
  });

  it('keeps the numbers when only the chart fails', async () => {
    server.use(
      http.get('*/dashboard/revenue-by-hour', () => HttpResponse.json({}, { status: 500 })),
    );
    await renderAsManager();
    expect(await screen.findByTestId('revenue-error')).toBeOnTheScreen();
    expect(screen.getByTestId('stat-revenue')).toBeOnTheScreen();
  });
});
