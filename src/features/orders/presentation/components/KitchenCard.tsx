import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Button, Text } from '@/design-system';

import { orderStatusTone } from '../order-status';
import { OrderItems } from './OrderItems';

import type { Lateness, Order } from '../../domain';

export interface KitchenCardProps {
  order: Order;
  lateness: Lateness;
  highlighted?: boolean;
  /** Omit for the read-only C2 list. */
  onAccept?: (order: Order) => void;
  onComplete?: (order: Order) => void;
}

/** C1 ticket: table tile, number, waiting time (red when overdue), TRỄ badge, items, action. */
export function KitchenCard({
  order,
  lateness,
  highlighted = false,
  onAccept,
  onComplete,
}: KitchenCardProps) {
  const { t } = useTranslation('kitchen');
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const tone = orderStatusTone(theme.colors, order.status);
  const meta = t('meta', { minutes: lateness.minutes, waiter: order.waiterName });
  const table = tc('tableName', { name: order.tableName });
  const a11y = [table, order.number, meta, lateness.late ? t('late') : null]
    .filter(Boolean)
    .join(', ');

  const action = () => {
    if (order.status === 'pending' && onAccept) {
      return (
        <Button
          label={t('accept')}
          variant="primary"
          fullWidth
          accessibilityLabel={`${t('accept')}, ${table}`}
          onPress={() => onAccept(order)}
          testID={`kitchen-accept-${order.id}`}
        />
      );
    }
    if (order.status === 'cooking' && onComplete) {
      return (
        <Button
          label={t('complete')}
          icon="check"
          variant="warning"
          fullWidth
          accessibilityLabel={`${t('complete')}, ${table}`}
          onPress={() => onComplete(order)}
          testID={`kitchen-complete-${order.id}`}
        />
      );
    }
    if (order.status === 'ready') {
      return (
        <View style={styles.notified}>
          <Text variant="body" weight="bold" color={theme.colors.status.success.fg}>
            {t('notified')}
          </Text>
        </View>
      );
    }
    return null;
  };

  return (
    <View
      style={[styles.card, { borderColor: highlighted ? theme.colors.brand.light : tone.border }]}
      testID={`kitchen-order-${order.id}`}
    >
      <View style={styles.header} accessible accessibilityLabel={a11y}>
        <View style={[styles.tile, { backgroundColor: tone.chip }]}>
          <Text variant="body" weight="heavy" color={tone.fg} numberOfLines={1}>
            {order.tableName}
          </Text>
        </View>
        <View style={styles.title}>
          <Text variant="body" weight="bold">
            {order.number}
          </Text>
          <Text
            variant="caption"
            weight={lateness.overdue ? 'bold' : 'regular'}
            color={lateness.overdue ? theme.colors.status.danger.fg : theme.colors.text.tertiary}
            testID={`kitchen-meta-${order.id}`}
          >
            {meta}
          </Text>
        </View>
        {lateness.late ? (
          <View style={styles.late} testID={`kitchen-late-${order.id}`}>
            <Text variant="micro" weight="heavy" color={theme.colors.status.danger.on}>
              {t('late')}
            </Text>
          </View>
        ) : null}
      </View>
      <OrderItems items={order.items} variant="kitchen" />
      {action()}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    gap: theme.space[12],
    padding: theme.space[14],
    borderRadius: theme.radius.xl,
    borderWidth: theme.size.borderStrong,
    backgroundColor: theme.colors.surface[1],
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.space[10] },
  tile: {
    width: theme.size.tileMd,
    height: theme.size.tileMd,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, gap: theme.space[2] },
  late: {
    paddingVertical: theme.space[3],
    paddingHorizontal: theme.space[8],
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.status.danger.fg,
  },
  notified: {
    alignItems: 'center',
    paddingVertical: theme.space[12],
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.status.success.bg,
  },
}));
