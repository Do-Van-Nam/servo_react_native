import { useQuery } from '@tanstack/react-query';

import { useUseCases } from '@/composition';
import { unwrap } from '@/core/query';

import { dashboardKeys } from '../query-keys';

export const useDashboardSummary = () => {
  const { dashboard } = useUseCases();
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: () => unwrap(dashboard.getSummary()),
  });
};

export const useRevenueByHour = () => {
  const { dashboard } = useUseCases();
  return useQuery({
    queryKey: dashboardKeys.revenueByHour(),
    queryFn: () => unwrap(dashboard.getRevenueByHour()),
  });
};

export const useTopDishes = () => {
  const { dashboard } = useUseCases();
  return useQuery({
    queryKey: dashboardKeys.topDishes(),
    queryFn: () => unwrap(dashboard.getTopDishes()),
  });
};
