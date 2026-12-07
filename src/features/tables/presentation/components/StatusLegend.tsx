import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { StatusDot, Text } from '@/design-system';

import { countByStatus, TABLE_STATUSES, type Table } from '../../domain';
import { tableStatusTone } from '../table-status';

/** "● Trống · 4   ● Đang phục vụ · 3   ● Chờ thanh toán · 2" */
export function StatusLegend({ tables }: { tables: readonly Table[] }) {
  const { t } = useTranslation('tables');
  const { theme } = useUnistyles();
  const counts = countByStatus(tables);
  return (
    <View style={styles.row} testID="tables-legend">
      {TABLE_STATUSES.map((status) => (
        <View key={status} style={styles.item}>
          <StatusDot color={tableStatusTone(theme.colors, status).fg} />
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {t('legend', { label: t(`status.${status}`), count: counts[status] })}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[14] },
  item: { flexDirection: 'row', alignItems: 'center', gap: theme.space[6] },
}));
