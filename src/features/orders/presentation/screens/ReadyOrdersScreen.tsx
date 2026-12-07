import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { AutoGrid, EmptyState, ErrorView, Screen, Skeleton } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { KitchenCard } from '../components/KitchenCard';
import { useKitchenBoard } from '../hooks/use-kitchen-board';

/** Design: ready cards share the kitchen column width. */
const CARD_MIN_WIDTH = 240;
const SKELETON_COUNT = 2;

/** C2 — read-only list of tickets waiting at the pass for a waiter. */
export function ReadyOrdersScreen() {
  const { t } = useTranslation('kitchen');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const errorMessage = useErrorMessage();
  const { orders, columns, latenessOf } = useKitchenBoard();
  const ready = columns.ready;

  const renderContent = () => {
    if (orders.isPending) {
      return (
        <View style={styles.loading} testID="ready-loading">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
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
          testID="ready-error"
        />
      );
    }
    if (ready.length === 0) {
      return <EmptyState icon="check" title={t('empty')} testID="ready-empty" />;
    }
    return (
      <AutoGrid minItemWidth={CARD_MIN_WIDTH} gap={14} testID="ready-list">
        {ready.map((order) => (
          <KitchenCard key={order.id} order={order} lateness={latenessOf(order)} />
        ))}
      </AutoGrid>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={t('readyTitle')}
        subtitle={orders.data ? t('readySubtitle', { count: ready.length }) : undefined}
      />
      <Screen
        refreshing={orders.isRefetching}
        onRefresh={() => void orders.refetch()}
        testID="ready-orders"
      >
        {renderContent()}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  loading: { gap: theme.space[10] },
}));
