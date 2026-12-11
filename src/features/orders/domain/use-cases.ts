import { appError, err, type AppError, type Result } from '@/core/types';

import { toNewOrder, type Cart } from './cart';
import {
  ACTIVE_STATUSES,
  canApply,
  type KitchenSettings,
  type Order,
  type OrderAction,
} from './order';

import type { OrdersRepository } from './orders-repository';

export interface OrdersUseCases {
  /** Orders not served yet (waiter status list, kitchen queue, badges). */
  listActive(): Promise<Result<Order[], AppError>>;
  /** Sends the cart of a table to the kitchen. */
  placeOrder(tableId: string, cart: Cart): Promise<Result<Order, AppError>>;
  /** accept / complete / serve — refused locally when the order is not in the expected status. */
  apply(order: Pick<Order, 'id' | 'status'>, action: OrderAction): Promise<Result<Order, AppError>>;
  getKitchenSettings(): Promise<Result<KitchenSettings, AppError>>;
}

export const createOrdersUseCases = (repository: OrdersRepository): OrdersUseCases => ({
  listActive: () => repository.list({ statuses: ACTIVE_STATUSES }),
  placeOrder: async (tableId, cart) => {
    if (cart.length === 0) {
      return err(appError('validation', 'Order has no items', { code: 'EMPTY_ORDER' }));
    }
    return repository.create(toNewOrder(tableId, cart));
  },
  apply: async (order, action) => {
    if (!canApply(order, action)) {
      return err(
        appError('conflict', `Cannot ${action} an order that is ${order.status}`, {
          code: 'ORDER_INVALID_TRANSITION',
        }),
      );
    }
    return repository.apply(order.id, action);
  },
  getKitchenSettings: () => repository.getKitchenSettings(),
});
