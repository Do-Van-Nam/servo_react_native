import { minutesSince } from '@/core/utils';

export const ORDER_STATUSES = ['pending', 'cooking', 'ready', 'served'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Statuses still in the kitchen / on the pass (everything but `served`). */
export const ACTIVE_STATUSES = ['pending', 'cooking', 'ready'] as const;
export type ActiveStatus = (typeof ACTIVE_STATUSES)[number];

/** Kitchen notes are stored as codes and translated on the client (G15). */
export const NOTE_CODES = ['notSpicy', 'lessIce', 'noOnion', 'extraVeg', 'serveFirst'] as const;
export type NoteCode = (typeof NOTE_CODES)[number];

export const isNoteCode = (v: string): v is NoteCode =>
  (NOTE_CODES as readonly string[]).includes(v);

export interface OrderItem {
  readonly dishId: string;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly qty: number;
  readonly notes: readonly NoteCode[];
  /** VND per unit. */
  readonly price: number;
}

export interface Order {
  readonly id: string;
  /** Display number, e.g. "#1049". */
  readonly number: string;
  readonly tableId: string;
  readonly tableName: string;
  readonly status: OrderStatus;
  readonly waiterName: string;
  /** ISO 8601. Waiting time is computed on the client (G10). */
  readonly createdAt: string;
  readonly items: readonly OrderItem[];
}

export interface KitchenSettings {
  readonly lateThresholdMinutes: number;
}

/** Kitchen actions and the status each one moves an order from → to. */
export const ORDER_TRANSITIONS = {
  accept: { from: 'pending', to: 'cooking' },
  complete: { from: 'cooking', to: 'ready' },
  serve: { from: 'ready', to: 'served' },
} as const satisfies Record<string, { from: OrderStatus; to: OrderStatus }>;
export type OrderAction = keyof typeof ORDER_TRANSITIONS;

/** The action that moves an order forward, if any (served orders are final). */
export const nextAction = (status: OrderStatus): OrderAction | null => {
  switch (status) {
    case 'pending':
      return 'accept';
    case 'cooking':
      return 'complete';
    case 'ready':
      return 'serve';
    case 'served':
      return null;
  }
};

export const canApply = (order: Pick<Order, 'status'>, action: OrderAction): boolean =>
  order.status === ORDER_TRANSITIONS[action].from;

export const applyAction = (order: Order, action: OrderAction): Order => ({
  ...order,
  status: ORDER_TRANSITIONS[action].to,
});

export const isActive = (order: Pick<Order, 'status'>): boolean => order.status !== 'served';

export interface Lateness {
  /** Whole minutes since the order was sent. */
  readonly minutes: number;
  /** "TRỄ" badge: still in the kitchen (pending / cooking) past the threshold. */
  readonly late: boolean;
  /** Red waiting time: past the threshold and not served yet (ready included). */
  readonly overdue: boolean;
}

export const lateness = (
  order: Pick<Order, 'status' | 'createdAt'>,
  thresholdMinutes: number,
  now: number = Date.now(),
): Lateness => {
  const minutes = minutesSince(order.createdAt, now);
  const overdue = minutes >= thresholdMinutes && order.status !== 'served';
  return {
    minutes,
    overdue,
    late: overdue && (order.status === 'pending' || order.status === 'cooking'),
  };
};

/** Oldest first: the order that has waited longest leads each kitchen column. */
export const byWaitedDesc = (a: Order, b: Order): number => a.createdAt.localeCompare(b.createdAt);

/** Kitchen columns, each sorted oldest first. */
export const groupByStatus = (orders: readonly Order[]): Record<ActiveStatus, Order[]> => {
  const groups: Record<ActiveStatus, Order[]> = { pending: [], cooking: [], ready: [] };
  for (const order of orders) {
    if (order.status !== 'served') groups[order.status].push(order);
  }
  for (const status of ACTIVE_STATUSES) groups[status].sort(byWaitedDesc);
  return groups;
};

export const countByStatus = (orders: readonly Order[]): Record<OrderStatus, number> => {
  const counts: Record<OrderStatus, number> = { pending: 0, cooking: 0, ready: 0, served: 0 };
  for (const order of orders) counts[order.status] += 1;
  return counts;
};
