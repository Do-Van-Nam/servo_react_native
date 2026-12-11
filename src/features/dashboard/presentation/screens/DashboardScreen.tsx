import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';
import { useErrorMessage } from '@/core/error';
import { useLanguage } from '@/core/i18n';
import { formatMoney } from '@/core/utils';
import { AutoGrid, BarChart, Card, ErrorView, Screen, Skeleton, StatCard } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { PanelCard } from '../components/PanelCard';
import { StatCardSkeleton } from '../components/StatCardSkeleton';
import { TableStatusPanel } from '../components/TableStatusPanel';
import { useDashboardSummary, useRevenueByHour, useTopDishes } from '../hooks/use-dashboard';

import type { DashboardSummary, HourlyRevenue } from '../../domain';

/** Design grid minimums: stat cards 200, panels 280 (`repeat(auto-fit, minmax(…, 1fr))`). */
const STAT_MIN_WIDTH = 200;
const PANEL_MIN_WIDTH = 280;
const STAT_COUNT = 4;

/** M1 — today's revenue, orders, tables and kitchen load; revenue by hour; table status. */
export function DashboardScreen() {
  const { t } = useTranslation('dashboard');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const errorMessage = useErrorMessage();
  const user = useSessionUser();
  const summary = useDashboardSummary();
  const revenue = useRevenueByHour();
  const top = useTopDishes();
  const stats = useStatCards(summary.data);

  const refreshing =
    (summary.isRefetching || revenue.isRefetching || top.isRefetching) && !summary.isPending;
  const refetchAll = () => {
    void summary.refetch();
    void revenue.refetch();
    void top.refetch();
  };
  const firstName = user?.name.split(' ').filter(Boolean).pop() ?? '';

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('greeting', { name: firstName })} subtitle={t('subtitle')} />
      <Screen refreshing={refreshing} onRefresh={refetchAll} testID="dashboard">
        {summary.isError ? (
          <ErrorView
            title={te('title')}
            message={errorMessage(summary.error)}
            retryLabel={tc('retry')}
            onRetry={refetchAll}
            testID="dashboard-error"
          />
        ) : (
          <>
            <AutoGrid mode="fit" minItemWidth={STAT_MIN_WIDTH} testID="dashboard-stats">
              {stats ?? Array.from({ length: STAT_COUNT }, (_, i) => <StatCardSkeleton key={i} />)}
            </AutoGrid>
            <View style={styles.panels}>
              <AutoGrid mode="fit" minItemWidth={PANEL_MIN_WIDTH}>
                <RevenuePanel
                  data={revenue.data}
                  error={revenue.isError ? errorMessage(revenue.error) : null}
                  onRetry={() => void revenue.refetch()}
                />
                {summary.data ? (
                  <TableStatusPanel tables={summary.data.tables} topDishes={top.data ?? null} />
                ) : (
                  <PanelSkeleton />
                )}
              </AutoGrid>
            </View>
          </>
        )}
      </Screen>
    </View>
  );
}

/** The four stat cards (design order: revenue, orders, tables in service, kitchen). */
function useStatCards(summary: DashboardSummary | undefined) {
  const { t } = useTranslation('dashboard');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  if (!summary) return null;
  const delta = summary.revenueDeltaPct;
  const up = delta === null || delta >= 0;
  const pct = delta === null ? 0 : Math.abs(delta);
  return [
    <StatCard
      key="revenue"
      label={t('revenueToday')}
      value={formatMoney(summary.revenueToday, lang)}
      delta={
        delta === null
          ? undefined
          : up
            ? t('revenueDelta', { pct })
            : t('revenueDeltaDown', { pct })
      }
      deltaColor={up ? theme.colors.status.success.fg : theme.colors.status.danger.fg}
      testID="stat-revenue"
    />,
    <StatCard
      key="orders"
      label={t('orders')}
      value={String(summary.orderCount)}
      delta={t('avgPerOrder', { amount: formatMoney(summary.avgPerOrder, lang) })}
      deltaColor={theme.colors.text.secondary}
      testID="stat-orders"
    />,
    <StatCard
      key="tables"
      label={t('tablesInService')}
      value={`${summary.tables.serving}/${summary.tables.total}`}
      delta={t('awaitingPayment', { count: summary.tables.billing })}
      deltaColor={theme.colors.status.attention.fg}
      testID="stat-tables"
    />,
    <StatCard
      key="kitchen"
      label={t('ticketsInKitchen')}
      value={String(summary.ticketsInKitchen)}
      delta={t('readyToServe', { count: summary.readyCount })}
      deltaColor={theme.colors.status.warning.fg}
      testID="stat-kitchen"
    />,
  ];
}

interface RevenuePanelProps {
  data: readonly HourlyRevenue[] | undefined;
  /** Translated error message, when loading failed. */
  error: string | null;
  onRetry: () => void;
}

function RevenuePanel({ data, error, onRetry }: RevenuePanelProps) {
  const { t } = useTranslation('dashboard');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  let body;
  if (error) {
    body = (
      <ErrorView
        compact
        title={te('title')}
        message={error}
        retryLabel={tc('retry')}
        onRetry={onRetry}
        testID="revenue-error"
      />
    );
  } else if (!data) {
    body = <Skeleton height={theme.size.chartHeight} radius="xs" />;
  } else {
    const spoken = data.map((d) => `${d.hour}h ${formatMoney(d.amount, lang)}`).join(', ');
    body = (
      <BarChart
        data={data.map((d) => ({ label: `${d.hour}h`, value: d.amount }))}
        accessibilityLabel={`${t('revenueByHour')}: ${spoken}`}
      />
    );
  }
  return (
    <PanelCard title={t('revenueByHour')} subtitle={t('today')} testID="dashboard-revenue">
      {body}
    </PanelCard>
  );
}

/** Table status card while the summary loads. */
function PanelSkeleton() {
  const { theme } = useUnistyles();
  return (
    <Card radius="cardLg" padding={18} style={styles.skeletonPanel}>
      <Skeleton width="50%" height={16} radius="bar" />
      <Skeleton width="30%" height={12} radius="bar" />
      <Skeleton height={theme.size.chartHeight} radius="xs" />
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  panels: { marginTop: theme.space[12] },
  skeletonPanel: { gap: theme.space[10] },
}));
