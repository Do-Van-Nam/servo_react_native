import { ok, type Result } from '@/core/types';

import {
  CHART_HOURS,
  createDashboardUseCases,
  occupancyPct,
  sharePct,
  TOP_DISHES_LIMIT,
  type DashboardRepository,
  type TopDish,
} from '..';

const dish = (rank: number): TopDish => ({
  rank,
  nameVi: `Món ${rank}`,
  nameEn: `Dish ${rank}`,
  sold: 10,
});

describe('dashboard rules', () => {
  it('counts serving and billing tables as occupied', () => {
    expect(occupancyPct({ total: 12, free: 6, serving: 4, billing: 2 })).toBe(50);
    expect(occupancyPct({ total: 0, free: 0, serving: 0, billing: 0 })).toBe(0);
    expect(sharePct(1, 3)).toBe(33);
  });
});

describe('dashboard use cases', () => {
  const repository: jest.Mocked<DashboardRepository> = {
    getSummary: jest.fn(),
    getRevenueByHour: jest.fn(async () =>
      ok([
        { hour: 13, amount: 500 },
        { hour: 22, amount: 9 },
      ]),
    ),
    getTopDishes: jest.fn(async (_limit: number): Promise<Result<readonly TopDish[], never>> =>
      ok([dish(3), dish(1), dish(2), dish(5), dish(4)]),
    ),
  };
  const useCases = createDashboardUseCases(repository);

  it('returns one bar per business hour, zero when nothing was sold', async () => {
    const res = await useCases.getRevenueByHour();
    expect(res.ok && res.value.map((b) => b.hour)).toEqual([11, 12, 13, 14, 15, 16, 17, 18]);
    expect(res.ok && res.value.find((b) => b.hour === 13)?.amount).toBe(500);
    expect(res.ok && res.value[0]?.amount).toBe(0);
    expect(res.ok && res.value).toHaveLength(CHART_HOURS.to - CHART_HOURS.from + 1);
  });

  it('orders best sellers by rank and keeps the top ones', async () => {
    const res = await useCases.getTopDishes();
    expect(repository.getTopDishes).toHaveBeenCalledWith(TOP_DISHES_LIMIT);
    expect(res.ok && res.value.map((d) => d.rank)).toEqual([1, 2, 3, 4]);
  });
});
