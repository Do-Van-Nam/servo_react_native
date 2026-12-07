import { mapResult, type AppError, type Result } from '@/core/types';

import type { DashboardSummary, HourlyRevenue, TopDish } from './dashboard';
import type { DashboardRepository } from './dashboard-repository';

/** Business hours shown on the revenue chart (design: 11h–18h). */
export const CHART_HOURS = { from: 11, to: 18 } as const;

/** Number of best sellers on the dashboard (design: 4). */
export const TOP_DISHES_LIMIT = 4;

export interface DashboardUseCases {
  getSummary(): Promise<Result<DashboardSummary, AppError>>;
  /** One entry per chart hour, sorted; hours without sales are 0. */
  getRevenueByHour(): Promise<Result<HourlyRevenue[], AppError>>;
  /** Best sellers, ordered by rank. */
  getTopDishes(): Promise<Result<TopDish[], AppError>>;
}

const fillChartHours = (items: readonly HourlyRevenue[]): HourlyRevenue[] => {
  const byHour = new Map(items.map((i) => [i.hour, i.amount]));
  return Array.from({ length: CHART_HOURS.to - CHART_HOURS.from + 1 }, (_, i) => {
    const hour = CHART_HOURS.from + i;
    return { hour, amount: byHour.get(hour) ?? 0 };
  });
};

export const createDashboardUseCases = (repository: DashboardRepository): DashboardUseCases => ({
  getSummary: () => repository.getSummary(),
  getRevenueByHour: async () => mapResult(await repository.getRevenueByHour(), fillChartHours),
  getTopDishes: async () =>
    mapResult(await repository.getTopDishes(TOP_DISHES_LIMIT), (items) =>
      [...items].sort((a, b) => a.rank - b.rank).slice(0, TOP_DISHES_LIMIT),
    ),
});
