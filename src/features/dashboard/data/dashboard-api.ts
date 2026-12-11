import type { HttpClient } from '@/core/network';

import {
  DashboardSummaryDtoSchema,
  ReadyOrdersDtoSchema,
  RevenueByHourDtoSchema,
  TableBreakdownDtoSchema,
  TopDishesDtoSchema,
} from './dashboard-dto';

/** Largest page `GET /orders` serves. */
const MAX_ORDERS_PAGE = 100;

/** Remote data source: raw endpoints, DTOs in and out. Every figure is for "today" server-side. */
export const createDashboardApi = (http: HttpClient) => ({
  getSummary: () => http.get('/dashboard/summary', { schema: DashboardSummaryDtoSchema }),
  getTableBreakdown: () => http.get('/dashboard/tables', { schema: TableBreakdownDtoSchema }),
  getReadyOrders: () =>
    http.get('/orders', {
      schema: ReadyOrdersDtoSchema,
      params: { status: ['READY'], limit: MAX_ORDERS_PAGE },
    }),
  getRevenueByHour: () =>
    http.get('/dashboard/revenue-by-hour', { schema: RevenueByHourDtoSchema }),
  getTopDishes: () => http.get('/dashboard/top-dishes', { schema: TopDishesDtoSchema }),
});

export type DashboardApi = ReturnType<typeof createDashboardApi>;
