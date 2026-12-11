import type { HttpClient } from '@/core/network';

import {
  KitchenSettingsDtoSchema,
  OrderDtoSchema,
  OrderPageDtoSchema,
  toApiStatus,
  toCreateOrderDto,
} from './order-dto';

import type { NewOrder, OrderAction, OrderFilter } from '../domain';

/** Largest page the API serves. */
export const ORDER_PAGE_SIZE = 100;

/** Remote data source: raw endpoints, DTOs in and out. */
export const createOrdersApi = (http: HttpClient) => ({
  list: (filter: OrderFilter, cursor: string | undefined) =>
    http.get('/orders', {
      schema: OrderPageDtoSchema,
      params: {
        status: filter.statuses?.map(toApiStatus),
        tableId: filter.tableId,
        cursor,
        limit: ORDER_PAGE_SIZE,
      },
    }),
  create: (order: NewOrder) =>
    http.post('/orders', toCreateOrderDto(order), { schema: OrderDtoSchema }),
  apply: (orderId: string, action: OrderAction) =>
    http.post(`/orders/${encodeURIComponent(orderId)}/${action}`, {}, { schema: OrderDtoSchema }),
  getKitchenSettings: () => http.get('/settings/kitchen', { schema: KitchenSettingsDtoSchema }),
});

export type OrdersApi = ReturnType<typeof createOrdersApi>;
