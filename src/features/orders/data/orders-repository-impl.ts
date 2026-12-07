import { mapResult } from '@/core/types';

import { toKitchenSettings, toOrder } from './order-dto';

import type { OrdersRepository } from '../domain';
import type { OrdersApi } from './orders-api';

export const createOrdersRepository = (api: OrdersApi): OrdersRepository => ({
  list: async (filter) => mapResult(await api.list(filter), (dto) => dto.items.map(toOrder)),
  create: async (order) => mapResult(await api.create(order), toOrder),
  apply: async (orderId, action) => mapResult(await api.apply(orderId, action), toOrder),
  getKitchenSettings: async () => mapResult(await api.getKitchenSettings(), toKitchenSettings),
});
