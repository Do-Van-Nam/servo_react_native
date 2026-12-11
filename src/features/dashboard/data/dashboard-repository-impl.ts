import { mapResult, ok } from '@/core/types';

import { toDashboardSummary, toHourlyRevenue, toTopDishes } from './dashboard-dto';

import type { DashboardRepository } from '../domain';
import type { DashboardApi } from './dashboard-api';

export const createDashboardRepository = (api: DashboardApi): DashboardRepository => ({
  /** The summary card set is built from three endpoints, fetched in parallel. */
  async getSummary() {
    const [summary, tables, ready] = await Promise.all([
      api.getSummary(),
      api.getTableBreakdown(),
      api.getReadyOrders(),
    ]);
    if (!summary.ok) return summary;
    if (!tables.ok) return tables;
    if (!ready.ok) return ready;
    return ok(toDashboardSummary(summary.value, tables.value, ready.value.items.length));
  },
  getRevenueByHour: async () => mapResult(await api.getRevenueByHour(), toHourlyRevenue),
  getTopDishes: async (limit) =>
    mapResult(await api.getTopDishes(), (dto) => toTopDishes(dto, limit)),
});
