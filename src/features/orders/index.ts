/** Public API of the orders feature (routes and other features import only this file). */
export {
  ORDER_STATUSES,
  type NoteCode,
  type Order,
  type OrderItem,
  type OrderStatus,
} from './domain';
export {
  KitchenQueueScreen,
  kitchenKeys,
  OrderScreen,
  ordersKeys,
  OrderStatusScreen,
  ReadyOrdersScreen,
  usePendingOrderCount,
  useReadyOrderCount,
} from './presentation';
export type { OrdersModule } from './di';
