import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { navigation, PATHS } from '@/core/navigation';
import {
  dialog,
  EmptyState,
  ErrorView,
  Screen,
  SegmentedControl,
  Skeleton,
  Text,
  toast,
} from '@/design-system';
import { ScreenHeader } from '@/shared';

import { countByStatus, groupByZone, type Table } from '../../domain';
import { AutoGrid } from '../components/AutoGrid';
import { StatusLegend } from '../components/StatusLegend';
import { TableListRow, TableTile } from '../components/TableTile';
import { useTableView, type TableView } from '../hooks/use-table-view';
import { useRequestBill, useTables } from '../hooks/use-tables';

const SKELETON_COUNT = 6;

/** W1 — waiter floor map (tiles by zone) or list; tap opens ordering, long-press asks for the bill. */
export function FloorMapScreen() {
  const { t } = useTranslation('tables');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const errorMessage = useErrorMessage();
  const tables = useTables();
  const requestBill = useRequestBill();
  const [view, setView] = useTableView();

  const list = tables.data ?? [];
  const subtitle = tables.data
    ? t('subtitle', { total: list.length, free: countByStatus(list).free })
    : undefined;

  const open = (table: Table) => navigation.navigate(PATHS.waiter.order(table.id));

  const askForBill = async (table: Table) => {
    const confirmed = await dialog.confirm({
      title: t('requestBill'),
      message: tc('tableName', { name: table.name }),
      confirmLabel: t('requestBill'),
      cancelLabel: tc('cancel'),
    });
    if (!confirmed) return;
    requestBill.mutate(table, {
      onSuccess: (updated) => toast.success(t('requestBillDone', { name: updated.name })),
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  const viewOptions = [
    { value: 'map', label: t('mapView') },
    { value: 'list', label: t('listView') },
  ] as const satisfies readonly { value: TableView; label: string }[];

  const renderContent = () => {
    if (tables.isPending) return <FloorSkeleton view={view} />;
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
    if (list.length === 0) {
      return <EmptyState icon="grid" title={t('empty')} testID="tables-empty" />;
    }
    const cellProps = { onOpen: open, onRequestBill: (table: Table) => void askForBill(table) };
    return (
      <>
        <StatusLegend tables={list} />
        {view === 'map' ? (
          <View style={styles.zones}>
            {groupByZone(list).map(({ zone, tables: inZone }) => (
              <View key={zone} testID={`zone-${zone}`}>
                <Text variant="label" tone="secondary" style={styles.zoneLabel}>
                  {tc(`zones.${zone}`)}
                </Text>
                <AutoGrid minItemWidth={theme.size.tableTileMin} gap={theme.space[10]}>
                  {inZone.map((table) => (
                    <TableTile key={table.id} table={table} {...cellProps} />
                  ))}
                </AutoGrid>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.list}>
            {list.map((table) => (
              <TableListRow key={table.id} table={table} {...cellProps} />
            ))}
          </View>
        )}
      </>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('mapView')} subtitle={subtitle} />
      <Screen
        refreshing={tables.isRefetching}
        onRefresh={() => void tables.refetch()}
        contentStyle={styles.content}
        testID="floor-map"
      >
        <SegmentedControl
          options={viewOptions}
          value={view}
          onChange={setView}
          accessibilityLabel={`${t('mapView')} / ${t('listView')}`}
          testID="tables-view"
        />
        {renderContent()}
      </Screen>
    </View>
  );
}

function FloorSkeleton({ view }: { view: TableView }) {
  const { theme } = useUnistyles();
  const items = Array.from({ length: SKELETON_COUNT }, (_, i) => i);
  return (
    <View testID="tables-loading">
      {view === 'map' ? (
        <AutoGrid minItemWidth={theme.size.tableTileMin} gap={theme.space[10]}>
          {items.map((i) => (
            <Skeleton key={i} height={theme.size.tableTileMin} radius="lg" />
          ))}
        </AutoGrid>
      ) : (
        <View style={styles.list}>
          {items.map((i) => (
            <Skeleton key={i} height={theme.size.tileMd + theme.space[14] * 2} radius="md" />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  content: { gap: theme.space[16] },
  zones: { gap: theme.space[20] },
  zoneLabel: { marginBottom: theme.space[10] },
  list: { gap: theme.space[8] },
}));
