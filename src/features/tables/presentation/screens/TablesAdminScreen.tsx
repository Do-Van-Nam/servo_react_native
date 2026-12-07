import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { navigation, PATHS } from '@/core/navigation';
import { Button, EmptyState, ErrorView, Screen, Skeleton, toast } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { canDeleteTable, zonesInUse, type Table } from '../../domain';
import { AutoGrid } from '../components/AutoGrid';
import { TableAdminCard } from '../components/TableAdminCard';
import { useDeleteTable, useTables } from '../hooks/use-tables';

const ADMIN_CARD_MIN_WIDTH = 240;
const SKELETON_COUNT = 4;
const SKELETON_HEIGHT = 132;

/** M4 — manager table list: add, edit (form sheet), delete with undo. */
export function TablesAdminScreen() {
  const { t } = useTranslation('tables');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const errorMessage = useErrorMessage();
  const tables = useTables();
  const deletion = useDeleteTable();

  const visible = (tables.data ?? []).filter((table) => !deletion.pendingIds.has(table.id));
  const subtitle = tables.data
    ? t('admin.subtitle', {
        total: visible.length,
        zones: zonesInUse(visible)
          .map((zone) => tc(`zones.${zone}`))
          .join(' / '),
      })
    : undefined;

  const add = () => navigation.navigate(PATHS.manager.tablesForm());
  const edit = (table: Table) => navigation.navigate(PATHS.manager.tablesForm(table.id));
  const remove = (table: Table) => {
    if (!canDeleteTable(table)) {
      toast.error(t('admin.cannotDeleteBusy'));
      return;
    }
    deletion.remove(table.id, tc('tableName', { name: table.name }));
  };

  const renderContent = () => {
    if (tables.isPending) {
      return (
        <AutoGrid minItemWidth={ADMIN_CARD_MIN_WIDTH} gap={theme.space[10]} testID="tables-loading">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <Skeleton key={i} height={SKELETON_HEIGHT} radius="lg" />
          ))}
        </AutoGrid>
      );
    }
    if (tables.isError && !tables.data) {
      return (
        <ErrorView
          title={te('title')}
          message={errorMessage(tables.error)}
          retryLabel={tc('retry')}
          onRetry={() => void tables.refetch()}
          testID="tables-error"
        />
      );
    }
    if (visible.length === 0) {
      return <EmptyState icon="grid" title={t('empty')} testID="tables-empty" />;
    }
    return (
      <AutoGrid minItemWidth={ADMIN_CARD_MIN_WIDTH} gap={theme.space[10]}>
        {visible.map((table) => (
          <TableAdminCard key={table.id} table={table} onEdit={edit} onDelete={remove} />
        ))}
      </AutoGrid>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('admin.title')} subtitle={subtitle} />
      <Screen
        refreshing={tables.isRefetching}
        onRefresh={() => void tables.refetch()}
        testID="tables-admin"
      >
        <View style={styles.add}>
          <Button label={t('admin.add')} icon="add" onPress={add} testID="add-table" />
        </View>
        {renderContent()}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  add: { alignItems: 'flex-start', marginBottom: theme.space[14] },
}));
