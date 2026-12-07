import type { AppError, Result } from '@/core/types';

import type { NewOrder } from './cart';
import type { KitchenSettings, Order, OrderAction, OrderStatus } from './order';

export interface OrderFilter {
  readonly statuses?: readonly OrderStatus[];
  readonly tableId?: string;
}

export interface OrdersRepository {
  list(filter: OrderFilter): Promise<Result<Order[], AppError>>;
  create(order: NewOrder): Promise<Result<Order, AppError>>;
  apply(orderId: string, action: OrderAction): Promise<Result<Order, AppError>>;
  getKitchenSettings(): Promise<Result<KitchenSettings, AppError>>;
}
