import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable, StatusDot, Text } from '@/design-system';

import { canRequestBill, type Table } from '../../domain';
import { tableStatusTone } from '../table-status';
import { useTableLabels } from './table-labels';

interface TableCellProps {
  table: Table;
  onOpen: (table: Table) => void;
  onRequestBill: (table: Table) => void;
}

/** Long-press (or the screen-reader action) on a serving table asks for the bill. */
const useCellActions = ({ table, onRequestBill }: TableCellProps) => {
  const { t } = useTranslation('tables');
  const billable = canRequestBill(table);
  return {
    onLongPress: billable ? () => onRequestBill(table) : undefined,
    accessibilityActions: billable ? [{ name: 'requestBill', label: t('requestBill') }] : undefined,
    onAccessibilityAction: billable ? () => onRequestBill(table) : undefined,
  };
};

/** Floor map tile: square, tinted by status (radius 18, padding 12, 1.5 border). */
export function TableTile(props: TableCellProps) {
  const { table, onOpen } = props;
  const { theme } = useUnistyles();
  const labels = useTableLabels();
  const tone = tableStatusTone(theme.colors, table.status);
  return (
    <Pressable
      onPress={() => onOpen(table)}
      {...useCellActions(props)}
      accessibilityRole="button"
      accessibilityLabel={labels.a11y(table)}
      style={[styles.tile, { backgroundColor: tone.bg, borderColor: tone.border }]}
      testID={`table-${table.id}`}
    >
      <View style={styles.top}>
        <Text variant="titleMd" weight="heavy" numberOfLines={1} style={styles.name}>
          {table.name}
        </Text>
        <StatusDot color={tone.fg} />
      </View>
      <View>
        <Text variant="caption" weight="semibold" color={tone.fg} numberOfLines={1}>
          {labels.status(table)}
        </Text>
        <Text variant="micro" tone="secondary" numberOfLines={1} style={styles.meta}>
          {labels.meta(table)}
        </Text>
      </View>
    </Pressable>
  );
}

/** List view row: 44 badge, zone · seats, meta, status chip. */
export function TableListRow(props: TableCellProps) {
  const { table, onOpen } = props;
  const { theme } = useUnistyles();
  const labels = useTableLabels();
  const tone = tableStatusTone(theme.colors, table.status);
  return (
    <Pressable
      onPress={() => onOpen(table)}
      {...useCellActions(props)}
      accessibilityRole="button"
      accessibilityLabel={labels.a11y(table)}
      style={styles.row}
      testID={`table-${table.id}`}
    >
      <View style={[styles.badge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
        <Text variant="body" weight="heavy" numberOfLines={1}>
          {table.name}
        </Text>
      </View>
      <View style={styles.rowText}>
        <Text variant="body" numberOfLines={1}>
          {labels.seatLine(table)}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.meta}>
          {labels.meta(table)}
        </Text>
      </View>
      <View style={[styles.chip, { backgroundColor: tone.chip }]}>
        <Text variant="caption" weight="bold" color={tone.fg} numberOfLines={1}>
          {labels.status(table)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  tile: {
    aspectRatio: 1,
    borderRadius: theme.radius.lg,
    borderWidth: theme.size.borderStrong,
    padding: theme.space[12],
    justifyContent: 'space-between',
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  name: { flexShrink: 1 },
  meta: { marginTop: theme.space[2] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[14],
    paddingVertical: theme.space[14],
    paddingHorizontal: theme.space[16],
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface[1],
  },
  badge: {
    width: theme.size.tileMd,
    height: theme.size.tileMd,
    borderRadius: theme.radius.sm,
    borderWidth: theme.size.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, minWidth: 0 },
  chip: {
    paddingVertical: theme.space[6],
    paddingHorizontal: theme.space[12],
    borderRadius: theme.radius.pill,
  },
}));
