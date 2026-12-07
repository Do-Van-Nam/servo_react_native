import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { useUseCases } from '@/composition';
import { navigation, PATHS } from '@/core/navigation';
import { QUERY_ROOTS, unwrap } from '@/core/query';
import { toast } from '@/design-system';

import { cartActions } from '../store/cart-store';

import type { Cart } from '../../domain';

/** Data that changes when a ticket reaches the kitchen. */
const STALE_ROOTS = [
  QUERY_ROOTS.orders,
  QUERY_ROOTS.kitchen,
  QUERY_ROOTS.tables,
  QUERY_ROOTS.dashboard,
] as const;

/** "Gửi bếp": sends the cart, clears it, toasts the ticket number and opens W3 on the new order. */
export const usePlaceOrder = () => {
  const { orders } = useUseCases();
  const queryClient = useQueryClient();
  const { t } = useTranslation('orders');

  return useMutation({
    mutationFn: ({ tableId, cart }: { tableId: string; cart: Cart }) =>
      unwrap(orders.placeOrder(tableId, cart)),
    onSuccess: (order, { tableId }) => {
      cartActions.clear(tableId);
      toast.success(t('sent', { number: order.number }), t('sentSub', { name: order.tableName }));
      for (const root of STALE_ROOTS) void queryClient.invalidateQueries({ queryKey: [root] });
      navigation.navigate(PATHS.waiter.orders(order.id));
    },
  });
};
