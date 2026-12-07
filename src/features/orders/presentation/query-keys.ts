import { QUERY_ROOTS } from '@/core/query';

export const ordersKeys = {
  all: () => [QUERY_ROOTS.orders] as const,
  /** pending + cooking + ready: shared by W3, the kitchen screens and the tab badges. */
  active: () => [QUERY_ROOTS.orders, 'active'] as const,
};

export const kitchenKeys = {
  all: () => [QUERY_ROOTS.kitchen] as const,
  settings: () => [QUERY_ROOTS.kitchen, 'settings'] as const,
};
