import type { AppError, Result } from '@/core/types';

import type { DashboardSummary, HourlyRevenue, TopDish } from './dashboard';

export interface DashboardRepository {
  getSummary(): Promise<Result<DashboardSummary, AppError>>;
  getRevenueByHour(): Promise<Result<readonly HourlyRevenue[], AppError>>;
  getTopDishes(limit: number): Promise<Result<readonly TopDish[], AppError>>;
}
