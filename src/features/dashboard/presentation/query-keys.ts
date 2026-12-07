import { QUERY_ROOTS } from '@/core/query';

export const dashboardKeys = {
  all: () => [QUERY_ROOTS.dashboard] as const,
  summary: () => [QUERY_ROOTS.dashboard, 'summary'] as const,
  revenueByHour: () => [QUERY_ROOTS.dashboard, 'revenueByHour'] as const,
  topDishes: () => [QUERY_ROOTS.dashboard, 'topDishes'] as const,
};
