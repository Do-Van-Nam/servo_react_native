import { useMemo } from 'react';

import { useNow } from './use-now';
import { useActiveOrders, useKitchenSettings } from './use-orders';
import { groupByStatus, lateness, type Order } from '../../domain';

/** Live kitchen data: columns (oldest first), the late threshold and a per-minute clock. */
export const useKitchenBoard = () => {
  const orders = useActiveOrders();
  const { lateThresholdMinutes } = useKitchenSettings();
  const now = useNow();
  const columns = useMemo(() => groupByStatus(orders.data ?? []), [orders.data]);
  return {
    orders,
    columns,
    latenessOf: (order: Order) => lateness(order, lateThresholdMinutes, now),
  };
};
