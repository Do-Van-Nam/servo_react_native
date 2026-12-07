import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { minutesSince } from '@/core/utils';
import { EmptyState, ErrorView, Screen, Skeleton } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { OrderCard } from '../components/OrderCard';
import { useNow } from '../hooks/use-now';
import { useActiveOrders, useApplyOrderAction } from '../hooks/use-orders';

import type { Order } from '../../domain';

const SKELETON_COUNT = 3;

/** W3 — the waiter's live list of orders not served yet; ready ones get "Đã mang ra bàn". */
export function OrderStatusScreen() {
  const { t } = useTranslation('orders');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const errorMessage = useErrorMessage();
  const { highlight } = useLocalSearchParams<{ highlight?: string }>();
  const orders = useActiveOrders();
  const applyAction = useApplyOrderAction();
  const now = useNow();

  const list = orders.data ?? [];
  const serve = (order: Order) => applyAction.mutate({ order, action: 'serve' });

  const renderContent = () => {
    if (orders.isPending) {
      return (
        <View style={styles.list} testID="orders-loading">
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
          testID="orders-error"
        />
      );
    }
    if (list.length === 0) {
      return (
        <EmptyState
          icon="clock"
          title={t('empty')}
          message={t('emptyMessage')}
          testID="orders-empty"
        />
      );
    }
    return (
      <View style={styles.list}>
        {list.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            minutes={minutesSince(order.createdAt, now)}
            highlighted={order.id === highlight}
            onServe={serve}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={t('statusTitle')}
        subtitle={orders.data ? t('statusSubtitle', { count: list.length }) : undefined}
      />
      <Screen
        refreshing={orders.isRefetching}
        onRefresh={() => void orders.refetch()}
        testID="order-status"
      >
        {renderContent()}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  list: { gap: theme.space[12] },
}));
