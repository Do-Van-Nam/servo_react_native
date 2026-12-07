import { mapResult } from '@/core/types';

import { toDashboardSummary, toHourlyRevenue, toTopDishes } from './dashboard-dto';

import type { DashboardRepository } from '../domain';
import type { DashboardApi } from './dashboard-api';

export const createDashboardRepository = (api: DashboardApi): DashboardRepository => ({
  getSummary: async () => mapResult(await api.getSummary(), toDashboardSummary),
  getRevenueByHour: async () => mapResult(await api.getRevenueByHour(), toHourlyRevenue),
  getTopDishes: async (limit) => mapResult(await api.getTopDishes(limit), toTopDishes),
});
