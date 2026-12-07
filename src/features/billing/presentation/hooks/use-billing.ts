import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useUseCases } from '@/composition';
import { useErrorMessage } from '@/core/error';
import { navigation, PATHS } from '@/core/navigation';
import { unwrap } from '@/core/query';
import { toast } from '@/design-system';
import { tableKeys } from '@/features/tables';

import { shouldRequestBill, type Bill, type BillableTable, type PaymentMethod } from '../../domain';
import { billingKeys, PAYMENT_STALE_ROOTS } from '../query-keys';

export const useBill = (tableId: string | undefined) => {
  const { billing } = useUseCases();
  return useQuery({
    queryKey: billingKeys.bill(tableId ?? ''),
    queryFn: () => unwrap(billing.getBill(tableId ?? '')),
    enabled: Boolean(tableId),
  });
};

/**
 * Opening the bill of a table still in service marks it "awaiting payment" (G4), once per table
 * while the screen is open. Best effort: the bill is shown either way.
 */
export const useRequestBillOnOpen = (table: BillableTable | undefined) => {
  const { billing } = useUseCases();
  const queryClient = useQueryClient();
  const requested = useRef(new Set<string>());
  useEffect(() => {
    if (!table || !shouldRequestBill(table) || requested.current.has(table.id)) return;
    requested.current.add(table.id);
    void billing.requestBill(table.id).then((result) => {
      if (result.ok) void queryClient.invalidateQueries({ queryKey: tableKeys.list() });
    });
  }, [billing, queryClient, table]);
};

/** Collects payment, refreshes everything it touched and opens the receipt (W5). */
export const usePay = () => {
  const { billing } = useUseCases();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  return useMutation({
    mutationFn: ({ bill, method }: { bill: Bill; method: PaymentMethod }) =>
      unwrap(billing.pay(bill, method)),
    onSuccess: (receipt) => {
      queryClient.setQueryData(billingKeys.receipt(receipt.paymentId), receipt);
      PAYMENT_STALE_ROOTS.forEach(
        (root) => void queryClient.invalidateQueries({ queryKey: [root] }),
      );
      navigation.navigate(PATHS.waiter.receipt(receipt.paymentId));
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
};

export const useReceipt = (paymentId: string | undefined) => {
  const { billing } = useUseCases();
  return useQuery({
    queryKey: billingKeys.receipt(paymentId ?? ''),
    queryFn: () => unwrap(billing.getReceipt(paymentId ?? '')),
    enabled: Boolean(paymentId),
  });
};

/** "In hóa đơn" / "Gửi hóa đơn": fire the request, confirm with a toast (G13). */
export const useReceiptAction = (action: 'print' | 'send') => {
  const { billing } = useUseCases();
  const { t } = useTranslation('billing');
  const errorMessage = useErrorMessage();
  return useMutation({
    mutationFn: (paymentId: string) =>
      unwrap(action === 'print' ? billing.printReceipt(paymentId) : billing.sendReceipt(paymentId)),
    onSuccess: () =>
      action === 'print'
        ? toast.success(t('printing'), t('printingSub'))
        : toast.success(t('sent'), t('sentSub')),
    onError: (error) => toast.error(errorMessage(error)),
  });
};
