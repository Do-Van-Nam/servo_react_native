import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Button, StatusChip, Text } from '@/design-system';

import { orderStatusTone } from '../order-status';
import { OrderItems } from './OrderItems';

import type { Order } from '../../domain';

export interface OrderCardProps {
  order: Order;
  /** Whole minutes since the order was sent. */
  minutes: number;
  highlighted?: boolean;
  onServe: (order: Order) => void;
}

/** W3 card: table, number · waiting time, status chip, items; ready orders get "Đã mang ra bàn". */
export function OrderCard({ order, minutes, highlighted = false, onServe }: OrderCardProps) {
  const { t } = useTranslation('orders');
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const tone = orderStatusTone(theme.colors, order.status);
  const table = tc('tableName', { name: order.tableName });
  const status = t(`status.${order.status}`);
  const meta = t('meta', { number: order.number, minutes });
  return (
    <View
      style={[styles.card, { borderColor: highlighted ? theme.colors.brand.light : tone.border }]}
      accessibilityLabel={`${table}, ${meta}, ${status}`}
      testID={`order-${order.id}`}
    >
      <View style={styles.header}>
        <View style={styles.title}>
          <Text variant="titleSm" weight="heavy" numberOfLines={1}>
            {table}
          </Text>
          <Text variant="caption" tone="tertiary">
            {meta}
          </Text>
        </View>
        <StatusChip label={status} tone={tone} />
      </View>
      <OrderItems items={order.items} variant="waiter" />
      {order.status === 'ready' ? (
        <Button
          label={t('served')}
          icon="check"
          variant="success"
          fullWidth
          pulse
          accessibilityLabel={`${t('served')}, ${table}`}
          onPress={() => onServe(order)}
          testID={`order-serve-${order.id}`}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    gap: theme.space[12],
    padding: theme.space[16],
    borderRadius: theme.radius.xl,
    borderWidth: theme.size.borderStrong,
    backgroundColor: theme.colors.surface[1],
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.space[10] },
  title: { flex: 1, gap: theme.space[2] },
}));
