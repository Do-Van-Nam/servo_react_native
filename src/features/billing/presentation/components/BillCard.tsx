import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { formatMoney, localizedName } from '@/core/utils';
import { Card, Divider, Skeleton, Text } from '@/design-system';

import { lineAmount, type Bill, type BillLine } from '../../domain';

const SKELETON_LINES = 3;

/** Bill panel (W4): lines, subtotal, VAT and the large total. */
export function BillCard({ bill }: { bill: Bill }) {
  const { t } = useTranslation('billing');
  const language = useLanguage();
  const money = (amount: number) => formatMoney(amount, language);
  return (
    <Card radius="cardLg" padding={18} testID="bill-card">
      <Text variant="label" tone="secondary">
        {t('bill')}
      </Text>
      {bill.lines.length === 0 ? (
        <Text variant="bodySm" tone="secondary" style={styles.lines} testID="bill-no-lines">
          {t('noLines')}
        </Text>
      ) : (
        <View style={styles.lines}>
          {bill.lines.map((line, i) => (
            <BillLineRow key={`${line.dishId}-${i}`} line={line} money={money} />
          ))}
        </View>
      )}
      <Divider spacing={0} />
      <View style={styles.totals}>
        <AmountRow label={t('subtotal')} value={money(bill.subtotal)} />
        <AmountRow
          label={t('vat', { rate: Math.round(bill.vatRate * 100) })}
          value={money(bill.vat)}
        />
      </View>
      <View style={styles.totalRow}>
        <Text variant="bodyLg">{t('total')}</Text>
        <Text variant="numberXl" numberOfLines={1} testID="bill-total">
          {money(bill.total)}
        </Text>
      </View>
    </Card>
  );
}

function BillLineRow({ line, money }: { line: BillLine; money: (n: number) => string }) {
  const { t } = useTranslation('orders');
  const language = useLanguage();
  const noteLabels = t('notes', { returnObjects: true });
  const notes = line.notes.map((code) =>
    code in noteLabels ? noteLabels[code as keyof typeof noteLabels] : code,
  );
  return (
    <View style={styles.line}>
      <Text tone="secondary" weight="bold" style={styles.qty}>
        {`${line.qty}×`}
      </Text>
      <View style={styles.lineName}>
        <Text>{localizedName(line, language)}</Text>
        {notes.length > 0 ? (
          <Text variant="caption" tone="secondary">
            {notes.join(' · ')}
          </Text>
        ) : null}
      </View>
      <Text weight="semibold" numberOfLines={1}>
        {money(lineAmount(line))}
      </Text>
    </View>
  );
}

function AmountRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.amountRow}>
      <Text variant="bodySm" tone="secondary">
        {label}
      </Text>
      <Text variant="bodySm" tone="secondary">
        {value}
      </Text>
    </View>
  );
}

export function BillCardSkeleton() {
  return (
    <Card radius="cardLg" padding={18} testID="bill-loading">
      <Skeleton width="30%" height={14} />
      <View style={styles.lines}>
        {Array.from({ length: SKELETON_LINES }, (_, i) => (
          <Skeleton key={i} height={18} />
        ))}
      </View>
      <Skeleton width="50%" height={30} />
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  lines: { gap: theme.space[10], marginVertical: theme.space[14] },
  line: { flexDirection: 'row', gap: theme.space[10] },
  // Design: quantity column min-width 28.
  qty: { minWidth: theme.space[28] },
  lineName: { flex: 1, minWidth: 0 },
  totals: { marginTop: theme.space[14], gap: theme.space[6], marginBottom: theme.space[4] },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: theme.space[10],
    marginTop: theme.space[6],
  },
}));
