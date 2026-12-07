import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { useUseCases } from '@/composition';
import { CONSTANTS } from '@/core/config';
import { useErrorMessage } from '@/core/error';
import { QUERY_ROOTS, unwrap, useLiveRefetchInterval } from '@/core/query';
import { toast } from '@/design-system';

import {
  applyAction,
  isActive,
  type Order,
  type OrderAction,
  type OrderStatus,
} from '../../domain';
import { kitchenKeys, ordersKeys } from '../query-keys';

const useActiveOrdersQuery = <T>(
  refetchInterval: number | false,
  select?: (orders: Order[]) => T,
) => {
  const { orders } = useUseCases();
  return useQuery({
    queryKey: ordersKeys.active(),
    queryFn: () => unwrap(orders.listActive()),
    refetchInterval,
    select,
  });
};

/** Orders not served yet, polled while the screen is focused (paused in background / offline). */
export const useActiveOrders = () => useActiveOrdersQuery<Order[]>(useLiveRefetchInterval());

/**
 * Number of active orders in one status, for tab badges. Tab layouts are never "unfocused",
 * so the badge polls on the live interval; TanStack still pauses it in background / offline.
 */
const useOrderCount = (status: OrderStatus): number =>
  useActiveOrdersQuery(CONSTANTS.LIVE_REFETCH_MS, (list) =>
    list.reduce((n, o) => (o.status === status ? n + 1 : n), 0),
  ).data ?? 0;

/** Waiter "Đơn" tab badge: dishes waiting at the pass. */
export const useReadyOrderCount = () => useOrderCount('ready');

/** Chef "Hàng đợi" tab badge: tickets nobody accepted yet. */
export const usePendingOrderCount = () => useOrderCount('pending');

export const useKitchenSettings = () => {
  const { orders } = useUseCases();
  const query = useQuery({
    queryKey: kitchenKeys.settings(),
    queryFn: () => unwrap(orders.getKitchenSettings()),
  });
  return {
    ...query,
    lateThresholdMinutes:
      query.data?.lateThresholdMinutes ?? CONSTANTS.DEFAULT_LATE_THRESHOLD_MINUTES,
  };
};

const APPLY_KEY = [QUERY_ROOTS.orders, 'apply'] as const;

/**
 * accept / complete / serve. Optimistic: the card moves (or disappears once served) at once and
 * rolls back with an error toast if the server refuses. Success toasts follow the design.
 */
export const useApplyOrderAction = () => {
  const { orders } = useUseCases();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const { t } = useTranslation('orders');
  const { t: tk } = useTranslation('kitchen');
  const { t: tc } = useTranslation();
  const key = ordersKeys.active();

  const successToast = (order: Order, action: OrderAction) => {
    const table = { name: order.tableName };
    switch (action) {
      case 'accept':
        return toast.success(tk('accepted', { number: order.number }), tk('acceptedSub', table));
      case 'complete':
        return toast.success(tk('completed', { number: order.number }), tk('completedSub', table));
      case 'serve':
        return toast.success(t('served'), t('servedSub', { number: order.number }));
    }
  };

  return useMutation({
    mutationKey: APPLY_KEY,
    mutationFn: ({ order, action }: { order: Order; action: OrderAction }) =>
      unwrap(orders.apply(order, action)),
    onMutate: async ({ order, action }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Order[]>(key);
      queryClient.setQueryData<Order[]>(key, (list) =>
        list?.map((o) => (o.id === order.id ? applyAction(o, action) : o)).filter(isActive),
      );
      return { previous };
    },
    onError: (error, vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(errorMessage(error), tc('tableName', { name: vars.order.tableName }));
    },
    onSuccess: (_saved, { order, action }) => successToast(order, action),
    onSettled: (_data, _error, { action }) => {
      // Another optimistic change still in flight would be overwritten by a refetch: wait for it.
      if (queryClient.isMutating({ mutationKey: APPLY_KEY }) > 1) return;
      void queryClient.invalidateQueries({ queryKey: ordersKeys.all() });
      void queryClient.invalidateQueries({ queryKey: [QUERY_ROOTS.dashboard] });
      if (action === 'serve')
        void queryClient.invalidateQueries({ queryKey: [QUERY_ROOTS.tables] });
    },
  });
};
