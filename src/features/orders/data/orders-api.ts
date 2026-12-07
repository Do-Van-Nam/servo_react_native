import type { HttpClient } from '@/core/network';

import {
  KitchenSettingsDtoSchema,
  OrderDtoSchema,
  OrderListDtoSchema,
  toCreateOrderDto,
} from './order-dto';

import type { NewOrder, OrderAction, OrderFilter } from '../domain';

/** Remote data source: raw endpoints, DTOs in and out. */
export const createOrdersApi = (http: HttpClient) => ({
  list: (filter: OrderFilter) =>
    http.get('/orders', {
      schema: OrderListDtoSchema,
      params: { status: filter.statuses?.join(','), tableId: filter.tableId },
    }),
  create: (order: NewOrder) =>
    http.post('/orders', toCreateOrderDto(order), { schema: OrderDtoSchema }),
  apply: (orderId: string, action: OrderAction) =>
    http.post(`/orders/${encodeURIComponent(orderId)}/${action}`, {}, { schema: OrderDtoSchema }),
  getKitchenSettings: () => http.get('/settings/kitchen', { schema: KitchenSettingsDtoSchema }),
});

export type OrdersApi = ReturnType<typeof createOrdersApi>;
