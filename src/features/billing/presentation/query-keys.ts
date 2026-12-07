import { QUERY_ROOTS } from '@/core/query';

export const billingKeys = {
  /**
   * Under the tables root: order and table events (push, other screens) already invalidate
   * `tables`, so an open bill refreshes with them.
   */
  bill: (tableId: string) => [QUERY_ROOTS.tables, 'bill', tableId] as const,
  receipt: (paymentId: string) => [QUERY_ROOTS.payments, 'receipt', paymentId] as const,
};

/** Everything a payment changes: the table frees up, its orders go away, revenue moves. */
export const PAYMENT_STALE_ROOTS = [
  QUERY_ROOTS.tables,
  QUERY_ROOTS.orders,
  QUERY_ROOTS.kitchen,
  QUERY_ROOTS.payments,
  QUERY_ROOTS.dashboard,
] as const;
