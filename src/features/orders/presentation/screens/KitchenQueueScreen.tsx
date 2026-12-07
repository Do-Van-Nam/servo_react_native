import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import {
  AutoGrid,
  ErrorView,
  Screen,
  SegmentedControl,
  Skeleton,
  useDeviceLayout,
} from '@/design-system';
import { ScreenHeader } from '@/shared';

import { ACTIVE_STATUSES, type ActiveStatus, type Order } from '../../domain';
import { KitchenCard } from '../components/KitchenCard';
import { KitchenColumn } from '../components/KitchenColumn';
import { useKitchenBoard } from '../hooks/use-kitchen-board';
import { useApplyOrderAction } from '../hooks/use-orders';

/** Design: kitchen columns `repeat(auto-fit, minmax(240px, 1fr))`. */
const COLUMN_MIN_WIDTH = 240;

/** C1 — kitchen queue: three columns on tablet, a status filter on phone. */
export function KitchenQueueScreen() {
  const { t } = useTranslation('kitchen');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const { isTablet } = useDeviceLayout();
  const errorMessage = useErrorMessage();
  const { highlight } = useLocalSearchParams<{ highlight?: string }>();
  const { orders, columns, latenessOf } = useKitchenBoard();
  const applyAction = useApplyOrderAction();
  const [picked, setPicked] = useState<ActiveStatus>();

  // A notification tap (?highlight=) opens the column that holds the ticket.
  const target = orders.data?.find((o) => o.id === highlight);
  const filter: ActiveStatus =
    picked ?? (target && target.status !== 'served' ? target.status : 'pending');

  const counts = {
    pending: columns.pending.length,
    cooking: columns.cooking.length,
    ready: columns.ready.length,
  };

  const act = (order: Order) => {
    if (order.status === 'pending') applyAction.mutate({ order, action: 'accept' });
    else if (order.status === 'cooking') applyAction.mutate({ order, action: 'complete' });
  };

  const renderColumn = (status: ActiveStatus, showHeader: boolean) => (
    <KitchenColumn key={status} status={status} count={counts[status]} showHeader={showHeader}>
      {columns[status].map((order) => (
        <KitchenCard
          key={order.id}
          order={order}
          lateness={latenessOf(order)}
          highlighted={order.id === highlight}
          onAccept={act}
          onComplete={act}
        />
      ))}
    </KitchenColumn>
  );

  const renderContent = () => {
    if (orders.isPending) {
      return (
        <View style={styles.loading} testID="kitchen-loading">
          {Array.from({ length: isTablet ? 3 : 2 }, (_, i) => (
            <Skeleton key={i} height={theme.size.tileXl * 2} radius="xl" />
          ))}
        </View>
      );
    }
    if (orders.isError && !orders.data) {
      return (
        <ErrorView
          title={te('title')}
          message={errorMessage(orders.error)}
          retryLabel={tc('retry')}
          onRetry={() => void orders.refetch()}
          testID="kitchen-error"
        />
      );
    }
    if (isTablet) {
      return (
        <AutoGrid mode="fit" minItemWidth={COLUMN_MIN_WIDTH} gap={14} testID="kitchen-columns">
          {ACTIVE_STATUSES.map((status) => renderColumn(status, true))}
        </AutoGrid>
      );
    }
    return (
      <>
        <SegmentedControl
          options={ACTIVE_STATUSES.map((status) => ({
            value: status,
            label: t(`columns.${status}`),
            count: counts[status],
          }))}
          value={filter}
          onChange={setPicked}
          accessibilityLabel={t('filter')}
          testID="kitchen-filter"
        />
        {renderColumn(filter, false)}
      </>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('title')} subtitle={orders.data ? t('subtitle', counts) : undefined} />
      <Screen
        refreshing={orders.isRefetching}
        onRefresh={() => void orders.refetch()}
        contentStyle={styles.content}
        testID="kitchen-queue"
      >
        {renderContent()}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  content: { gap: theme.space[14] },
  loading: { gap: theme.space[10] },
}));
