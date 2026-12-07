import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Button, StatusDot, Text } from '@/design-system';

import { tableStatusTone } from '../table-status';
import { useTableLabels } from './table-labels';

import type { Table } from '../../domain';

interface TableAdminCardProps {
  table: Table;
  onEdit: (table: Table) => void;
  onDelete: (table: Table) => void;
}

/** M4 card: name + status dot + zone, capacity, Edit / Delete. */
export function TableAdminCard({ table, onEdit, onDelete }: TableAdminCardProps) {
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const labels = useTableLabels();
  const name = tc('tableName', { name: table.name });
  return (
    <View style={styles.card} testID={`admin-table-${table.id}`}>
      <View style={styles.head}>
        <Text variant="titleLg" weight="heavy" numberOfLines={1} style={styles.name}>
          {table.name}
        </Text>
        <View accessible accessibilityLabel={labels.status(table)}>
          <StatusDot color={tableStatusTone(theme.colors, table.status).fg} />
        </View>
        <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.zone}>
          {labels.zone(table)}
        </Text>
      </View>
      <Text variant="footnote" tone="secondary" style={styles.capacity}>
        {labels.capacity(table)}
      </Text>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            label={tc('edit')}
            variant="secondary"
            size="md"
            fullWidth
            onPress={() => onEdit(table)}
            accessibilityLabel={`${tc('edit')} ${name}`}
            testID={`edit-table-${table.id}`}
          />
        </View>
        <View style={styles.action}>
          <Button
            label={tc('delete')}
            variant="danger"
            size="md"
            fullWidth
            onPress={() => onDelete(table)}
            accessibilityLabel={`${tc('delete')} ${name}`}
            testID={`delete-table-${table.id}`}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    padding: theme.space[16],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface[1],
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: theme.space[10] },
  name: { flexShrink: 1 },
  zone: { marginLeft: 'auto' },
  capacity: { marginTop: theme.space[6] },
  actions: { flexDirection: 'row', gap: theme.space[8], marginTop: theme.space[12] },
  action: { flex: 1 },
}));
