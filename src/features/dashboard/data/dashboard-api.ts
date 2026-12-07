import type { HttpClient } from '@/core/network';

import {
  DashboardSummaryDtoSchema,
  RevenueByHourDtoSchema,
  TopDishesDtoSchema,
} from './dashboard-dto';

/** Remote data source: raw endpoints, DTOs in and out. Dates default to "today" server-side. */
export const createDashboardApi = (http: HttpClient) => ({
  getSummary: () => http.get('/dashboard/summary', { schema: DashboardSummaryDtoSchema }),
  getRevenueByHour: () =>
    http.get('/dashboard/revenue-by-hour', { schema: RevenueByHourDtoSchema }),
  getTopDishes: (limit: number) =>
    http.get('/dashboard/top-dishes', { schema: TopDishesDtoSchema, params: { limit } }),
});

export type DashboardApi = ReturnType<typeof createDashboardApi>;
