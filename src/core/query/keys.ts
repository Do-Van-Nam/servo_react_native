/**
 * Root query keys shared by features and by cross-cutting code (push invalidation, sign-out).
 * Every feature query key starts with one of these: `[QUERY_ROOTS.orders, 'list', filters]`.
 */
export const QUERY_ROOTS = {
  tables: 'tables',
  menu: 'menu',
  orders: 'orders',
  kitchen: 'kitchen',
  payments: 'payments',
  staff: 'staff',
  dashboard: 'dashboard',
  notificationPrefs: 'notificationPrefs',
} as const;

export type QueryRoot = (typeof QUERY_ROOTS)[keyof typeof QUERY_ROOTS];
