import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { useLanguage } from '@/core/i18n';
import { navigation, PATHS } from '@/core/navigation';
import { formatMoney } from '@/core/utils';
import { Button, Card, ErrorView, Icon, Screen, Skeleton, Text } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { useReceipt, useReceiptAction } from '../hooks/use-billing';

import type { Receipt } from '../../domain';

const SKELETON_HEIGHTS = [24, 120, 56] as const;

/** W5 — payment receipt: invoice no., method, amount; print / send / back to the floor map. */
export function ReceiptScreen() {
  const { t } = useTranslation('billing');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const { paymentId } = useLocalSearchParams<{ paymentId: string }>();
  const receipt = useReceipt(paymentId);

  const back = () =>
    router.canGoBack() ? router.back() : navigation.navigate(PATHS.waiter.bill());

  const renderBody = () => {
    if (receipt.isPending) {
      return (
        <View style={styles.skeleton} testID="receipt-loading">
          {SKELETON_HEIGHTS.map((h, i) => (
            <Skeleton key={i} height={h} radius="lg" />
          ))}
        </View>
      );
    }
    if (receipt.isError) {
      return (
        <ErrorView
          title={te('title')}
          message={errorMessage(receipt.error)}
          retryLabel={tc('retry')}
          onRetry={() => void receipt.refetch()}
          testID="receipt-error"
        />
      );
    }
    return <ReceiptBody receipt={receipt.data} />;
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('receiptTitle')} subtitle={t('receiptSubtitle')} back onBack={back} />
      <Screen maxWidth={theme.layout.maxContentForm} testID="receipt-screen">
        {renderBody()}
      </Screen>
    </View>
  );
}

function ReceiptBody({ receipt }: { receipt: Receipt }) {
  const { t } = useTranslation('billing');
  const { theme } = useUnistyles();
  const language = useLanguage();
  const print = useReceiptAction('print');
  const send = useReceiptAction('send');
  return (
    <View style={styles.body}>
      <View style={styles.tick} accessible={false}>
        <Icon
          name="tick"
          size={theme.size.receiptTick / 2}
          color={theme.colors.status.success.on}
        />
      </View>
      <Text variant="titleXl" align="center" accessibilityRole="header">
        {t('paidOk')}
      </Text>
      <Text variant="bodySm" tone="secondary" align="center" style={styles.sub}>
        {t('paidSub', { name: receipt.tableName })}
      </Text>

      <Card radius="cardLg" padding={18} style={styles.card} testID="receipt-card">
        <DetailRow label={t('invoiceNo')} value={receipt.invoiceNo} />
        <DetailRow label={t('method')} value={t(`methods.${receipt.method}`)} />
        <View style={styles.collected}>
          <Text variant="bodySm" tone="secondary">
            {t('collected')}
          </Text>
          <Text variant="titleXl" weight="heavy" testID="receipt-total">
            {formatMoney(receipt.total, language)}
          </Text>
        </View>
      </Card>

      <View style={styles.actions}>
        <Button
          label={t('print')}
          size="lg"
          fullWidth
          loading={print.isPending}
          onPress={() => print.mutate(receipt.paymentId)}
          testID="receipt-print"
        />
        <Button
          label={t('sendInvoice')}
          variant="secondary"
          size="lg"
          fullWidth
          loading={send.isPending}
          onPress={() => send.mutate(receipt.paymentId)}
          testID="receipt-send"
        />
        <Button
          label={t('backToTables')}
          variant="outline"
          size="lg"
          fullWidth
          onPress={() => navigation.navigate(PATHS.waiter.tables)}
          testID="receipt-back-to-tables"
        />
      </View>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text variant="bodySm" tone="secondary">
        {label}
      </Text>
      <Text variant="bodySm" weight="semibold">
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1 },
  skeleton: { gap: theme.space[16], paddingTop: theme.space[14] },
  body: { paddingTop: theme.space[14] },
  tick: {
    width: theme.size.receiptTick,
    height: theme.size.receiptTick,
    borderRadius: theme.size.receiptTick / 2,
    backgroundColor: theme.colors.status.success.fg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: theme.space[18],
  },
  sub: { marginTop: theme.space[4] },
  card: { marginVertical: theme.space[22] },
  detail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.space[8],
  },
  collected: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  actions: { gap: theme.space[10] },
}));
