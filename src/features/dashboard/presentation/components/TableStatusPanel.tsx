import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { localizedName } from '@/core/utils';
import { Divider, ProgressBar, Text, Tile } from '@/design-system';

import { PanelCard } from './PanelCard';
import { occupancyPct, sharePct, type TableCounts, type TopDish } from '../../domain';

const STATUSES = ['free', 'serving', 'billing'] as const;

interface TableStatusPanelProps {
  tables: TableCounts;
  /** Null while best sellers are loading or failed (the section is then left out). */
  topDishes: readonly TopDish[] | null;
}

/** "Tình trạng bàn": one bar per status, then the best sellers (design M1, right panel). */
export function TableStatusPanel({ tables, topDishes }: TableStatusPanelProps) {
  const { t } = useTranslation('dashboard');
  const { t: tt } = useTranslation('tables');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const tone = {
    free: theme.colors.status.success.fg,
    serving: theme.colors.status.warning.fg,
    billing: theme.colors.status.attention.fg,
  } as const;

  return (
    <PanelCard
      title={t('tableStatus')}
      subtitle={t('occupancy', { pct: occupancyPct(tables) })}
      testID="dashboard-table-status"
    >
      <View style={styles.legend}>
        {STATUSES.map((status) => {
          const label = tt(`status.${status}`);
          const count = tables[status];
          return (
            <View key={status} testID={`table-status-${status}`}>
              <View style={styles.legendRow}>
                <Text variant="bodySm">{label}</Text>
                <Text variant="bodySm" weight="bold">
                  {count}
                </Text>
              </View>
              <ProgressBar
                segments={[
                  { value: count, color: tone[status] },
                  { value: Math.max(tables.total - count, 0), color: 'transparent' },
                ]}
                accessibilityLabel={`${label}: ${count}/${tables.total} (${sharePct(count, tables.total)}%)`}
              />
            </View>
          );
        })}
      </View>
      {topDishes && topDishes.length > 0 ? (
        <>
          <View style={styles.divider}>
            <Divider spacing={0} />
          </View>
          <View style={styles.top} accessibilityRole="list" accessibilityLabel={t('topDishes')}>
            {topDishes.map((dish) => (
              <View key={dish.rank} style={styles.topRow} testID={`top-dish-${dish.rank}`}>
                <Tile
                  label={String(dish.rank)}
                  color={theme.colors.surface[2]}
                  textColor={theme.colors.text.secondary}
                  size={theme.size.tileSm}
                />
                <Text variant="bodySm" style={styles.topName} numberOfLines={1}>
                  {localizedName(dish, lang)}
                </Text>
                <Text variant="bodySm" tone="secondary">
                  {t('sold', { count: dish.sold })}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </PanelCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  legend: { gap: theme.space[12] },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.space[6],
  },
  divider: { marginTop: theme.space[18], marginBottom: theme.space[14] },
  top: { gap: theme.space[10] },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: theme.space[10] },
  topName: { flex: 1, minWidth: 0 },
}));
