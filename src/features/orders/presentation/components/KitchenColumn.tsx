import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { EmptyState, StatusDot, Text } from '@/design-system';

import { orderStatusTone } from '../order-status';

import type { ActiveStatus } from '../../domain';
import type { ReactNode } from 'react';

export interface KitchenColumnProps {
  status: ActiveStatus;
  count: number;
  /** Hide the header when a segmented filter already names the column (phone). */
  showHeader?: boolean;
  children: ReactNode;
}

/** One kitchen column: dot + title + count, cards, or a dashed "Không có đơn" box. */
export function KitchenColumn({ status, count, showHeader = true, children }: KitchenColumnProps) {
  const { t } = useTranslation('kitchen');
  const { theme } = useUnistyles();
  const title = t(`columns.${status}`);
  return (
    <View style={styles.column} testID={`kitchen-column-${status}`}>
      {showHeader ? (
        <View style={styles.header} accessibilityRole="header" accessible>
          <StatusDot color={orderStatusTone(theme.colors, status).fg} />
          <Text variant="bodySm" weight="bold">
            {title}
          </Text>
          <Text variant="caption" tone="tertiary">
            {count}
          </Text>
        </View>
      ) : null}
      {count === 0 ? (
        <EmptyState title={t('empty')} dashed testID={`kitchen-empty-${status}`} />
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  column: { gap: theme.space[10] },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.space[8] },
}));
