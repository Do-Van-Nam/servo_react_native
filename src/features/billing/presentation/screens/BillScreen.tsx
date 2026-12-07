import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { useLanguage } from '@/core/i18n';
import { navigation, PATHS } from '@/core/navigation';
import { formatMoney } from '@/core/utils';
import {
  AutoGrid,
  Button,
  Chip,
  EmptyState,
  ErrorView,
  Screen,
  Skeleton,
  Text,
} from '@/design-system';
import { useTables } from '@/features/tables';
import { ScreenHeader } from '@/shared';

import {
  billableTables,
  canPay,
  PAYMENT_METHODS,
  pickBillTable,
  type PaymentMethod,
} from '../../domain';
import { BillCard, BillCardSkeleton } from '../components/BillCard';
import { PaymentMethodCard } from '../components/PaymentMethodCard';
import { useBill, usePay, useRequestBillOnOpen } from '../hooks/use-billing';

/** Design: payment methods `repeat(auto-fit, minmax(150px, 1fr))`. */
const METHOD_MIN_WIDTH = 150;
const CHIP_SKELETON_WIDTH = 96;
const CHIP_SKELETON_COUNT = 3;

/** W4 — bill of a table, payment method, collect payment → receipt (W5). */
export function BillScreen() {
  const { t } = useTranslation('billing');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const language = useLanguage();
  const errorMessage = useErrorMessage();
  const params = useLocalSearchParams<{ tableId?: string }>();

  const tables = useTables();
  const [selectedId, setSelectedId] = useState(params.tableId);
  const [method, setMethod] = useState<PaymentMethod | null>(null);

  // A deep link / push (`?tableId=`) while the tab is already open switches the table
  // (state adjusted during render, React's pattern for "reset state when a prop changes").
  const [linkedId, setLinkedId] = useState(params.tableId);
  if (params.tableId !== linkedId) {
    setLinkedId(params.tableId);
    if (params.tableId) {
      setSelectedId(params.tableId);
      setMethod(null);
    }
  }

  const billable = billableTables(tables.data ?? []);
  const table = pickBillTable(tables.data ?? [], selectedId);
  const bill = useBill(table?.id);
  const pay = usePay();
  useRequestBillOnOpen(table);

  const selectTable = (id: string) => {
    setSelectedId(id);
    setMethod(null);
  };

  const refresh = () => {
    void tables.refetch();
    if (table) void bill.refetch();
  };

  const title = table ? t('title', { name: table.name }) : t('titleNoTable');

  const renderBody = () => {
    if (tables.isPending) return <BillSkeleton />;
    if (tables.isError && !tables.data) {
      return (
        <ErrorView
          title={te('title')}
          message={errorMessage(tables.error)}
          retryLabel={tc('retry')}
          onRetry={() => void tables.refetch()}
          testID="bill-error"
        />
      );
    }
    if (!table) {
      return (
        <EmptyState
          icon="receipt"
          title={t('noTables')}
          actionLabel={t('backToTables')}
          onAction={() => navigation.navigate(PATHS.waiter.tables)}
          testID="bill-empty"
        />
      );
    }

    const payable = bill.data !== undefined && canPay(bill.data);
    const total = bill.data ? formatMoney(bill.data.total, language) : '';
    return (
      <>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipsRow}
          accessibilityRole="tablist"
        >
          {billable.map((b) => (
            <Chip
              key={b.id}
              label={tc('tableName', { name: b.name })}
              selected={b.id === table.id}
              onPress={() => selectTable(b.id)}
              testID={`bill-table-${b.id}`}
            />
          ))}
        </ScrollView>

        {bill.isPending ? (
          <BillCardSkeleton />
        ) : bill.isError && !bill.data ? (
          <ErrorView
            compact
            title={te('title')}
            message={errorMessage(bill.error)}
            retryLabel={tc('retry')}
            onRetry={() => void bill.refetch()}
            testID="bill-lines-error"
          />
        ) : bill.data ? (
          <BillCard bill={bill.data} />
        ) : null}

        <Text variant="label" tone="secondary" style={styles.methodsTitle}>
          {t('methodsTitle')}
        </Text>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('methodsTitle')}>
          <AutoGrid mode="fit" minItemWidth={METHOD_MIN_WIDTH} gap={10}>
            {PAYMENT_METHODS.map((m) => (
              <PaymentMethodCard
                key={m}
                method={m}
                selected={method === m}
                onSelect={setMethod}
                disabled={pay.isPending}
              />
            ))}
          </AutoGrid>
        </View>

        <View style={styles.confirm}>
          <Button
            label={method ? t('confirm', { amount: total }) : t('pickMethod')}
            size="lg"
            fullWidth
            disabled={!method || !payable}
            loading={pay.isPending}
            onPress={() => {
              if (method && bill.data) pay.mutate({ bill: bill.data, method });
            }}
            testID="bill-confirm"
          />
        </View>
      </>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={title} subtitle={t('subtitle')} />
      <Screen
        refreshing={tables.isRefetching || bill.isRefetching}
        onRefresh={refresh}
        contentStyle={[styles.content, { maxWidth: theme.layout.maxContentWide }]}
        testID="bill-screen"
      >
        {renderBody()}
      </Screen>
    </View>
  );
}

function BillSkeleton() {
  const { theme } = useUnistyles();
  return (
    <View testID="bill-tables-loading">
      <View style={[styles.chips, styles.chipsRow]}>
        {Array.from({ length: CHIP_SKELETON_COUNT }, (_, i) => (
          <Skeleton key={i} width={CHIP_SKELETON_WIDTH} height={theme.size.hitMin} radius="pill" />
        ))}
      </View>
      <BillCardSkeleton />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1 },
  content: { width: '100%' },
  chipsRow: { flexGrow: 0, marginBottom: theme.space[16] },
  chips: { flexDirection: 'row', gap: theme.space[8] },
  methodsTitle: { marginTop: theme.space[20], marginBottom: theme.space[10] },
  confirm: { marginTop: theme.space[18] },
}));
