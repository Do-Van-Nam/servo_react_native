import { z } from 'zod';

import { PATHS, homeFor } from '../navigation/paths';
import { QUERY_ROOTS, type QueryRoot } from '../query/keys';

import type { Role } from '../types/role';

/** Ids arrive as strings in FCM data payloads but as numbers from some backends. */
const id = z.union([z.string(), z.number()]).transform(String);

/**
 * Contract for the `data` of every push / local notification (docs/NOTIFICATIONS.md).
 * Unknown or malformed payloads are ignored safely (tap → role home).
 */
export const NotificationPayloadSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('order.ready'), orderId: id, tableId: id }),
  z.object({ type: z.literal('order.created'), orderId: id, tableId: id }),
  z.object({ type: z.literal('order.late'), orderId: id }),
  z.object({ type: z.literal('table.billRequested'), tableId: id }),
  z.object({ type: z.literal('payment.completed'), paymentId: id }),
  z.object({ type: z.literal('reminder.table'), tableId: id }),
]);

export type NotificationPayload = z.infer<typeof NotificationPayloadSchema>;
export type NotificationType = NotificationPayload['type'];

export const parsePayload = (data: unknown): NotificationPayload | null => {
  const parsed = NotificationPayloadSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
};

/** Screen a tap opens. Role-aware where several roles receive the same type. */
export const routeForPayload = (payload: NotificationPayload | null, role: Role | null): string => {
  if (!payload) return role ? homeFor(role) : PATHS.root;
  switch (payload.type) {
    case 'order.ready':
      return PATHS.waiter.orders(payload.orderId);
    case 'order.created':
      return PATHS.chef.queue(payload.orderId);
    case 'order.late':
      return role === 'manager' ? PATHS.manager.dashboard : PATHS.chef.queue(payload.orderId);
    case 'table.billRequested':
      return PATHS.waiter.bill(payload.tableId);
    case 'payment.completed':
      return PATHS.manager.dashboard;
    case 'reminder.table':
      return PATHS.waiter.orders();
  }
};

/** Cached data a notification makes stale. */
export const staleRootsForPayload = (payload: NotificationPayload): readonly QueryRoot[] => {
  switch (payload.type) {
    case 'order.ready':
    case 'order.created':
    case 'order.late':
      return [QUERY_ROOTS.orders, QUERY_ROOTS.kitchen, QUERY_ROOTS.tables, QUERY_ROOTS.dashboard];
    case 'table.billRequested':
      return [QUERY_ROOTS.tables];
    case 'payment.completed':
      return [QUERY_ROOTS.payments, QUERY_ROOTS.tables, QUERY_ROOTS.orders, QUERY_ROOTS.dashboard];
    case 'reminder.table':
      return [];
  }
};

/** Shown as an in-app toast while the app is open (the rest use the system banner). */
export const IN_APP_TYPES: ReadonlySet<NotificationType> = new Set([
  'order.ready',
  'order.created',
]);
