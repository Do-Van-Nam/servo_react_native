import { mapResult, ok } from '@/core/types';

import { isListedOrder, toKitchenSettings, toOrder, type OrderDto } from './order-dto';

import type { OrdersRepository } from '../domain';
import type { OrdersApi } from './orders-api';

/**
 * Safety net for `list`: the screens show the live orders of a shift, far below this many pages.
 * Reaching it means the filter is too broad, not that more should be loaded.
 */
const MAX_PAGES = 5;

export const createOrdersRepository = (api: OrdersApi): OrdersRepository => ({
  /** Every order matching the filter (the kitchen board and bills need the full set). */
  async list(filter) {
    const all: OrderDto[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await api.list(filter, cursor);
      if (!res.ok) return res;
      all.push(...res.value.items);
      cursor = res.value.nextCursor ?? undefined;
      if (!cursor) break;
    }
    return ok(all.filter(isListedOrder).map(toOrder));
  },
  create: async (order) => mapResult(await api.create(order), toOrder),
  apply: async (orderId, action) => mapResult(await api.apply(orderId, action), toOrder),
  getKitchenSettings: async () => mapResult(await api.getKitchenSettings(), toKitchenSettings),
});
