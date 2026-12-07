import { z } from 'zod';

import type { DashboardSummary, HourlyRevenue, TopDish } from '../domain';

const money = z.number().int().nonnegative();
const count = z.number().int().nonnegative();

export const DashboardSummaryDtoSchema = z.object({
  revenueToday: money,
  revenueDeltaPct: z.number(),
  orderCount: count,
  avgPerOrder: money,
  tablesTotal: count,
  tablesFree: count,
  tablesServing: count,
  tablesBilling: count,
  ticketsInKitchen: count,
  readyCount: count,
});
export type DashboardSummaryDto = z.infer<typeof DashboardSummaryDtoSchema>;

export const RevenueByHourDtoSchema = z.object({
  items: z.array(z.object({ hour: z.number().int().min(0).max(23), amount: money })),
});

export const TopDishesDtoSchema = z.object({
  items: z.array(
    z.object({
      rank: z.number().int().positive(),
      nameVi: z.string(),
      nameEn: z.string(),
      sold: count,
    }),
  ),
});

export const toDashboardSummary = (dto: DashboardSummaryDto): DashboardSummary => ({
  revenueToday: dto.revenueToday,
  revenueDeltaPct: dto.revenueDeltaPct,
  orderCount: dto.orderCount,
  avgPerOrder: dto.avgPerOrder,
  tables: {
    total: dto.tablesTotal,
    free: dto.tablesFree,
    serving: dto.tablesServing,
    billing: dto.tablesBilling,
  },
  ticketsInKitchen: dto.ticketsInKitchen,
  readyCount: dto.readyCount,
});

export const toHourlyRevenue = (dto: z.infer<typeof RevenueByHourDtoSchema>): HourlyRevenue[] =>
  dto.items.map(({ hour, amount }) => ({ hour, amount }));

export const toTopDishes = (dto: z.infer<typeof TopDishesDtoSchema>): TopDish[] =>
  dto.items.map(({ rank, nameVi, nameEn, sold }) => ({ rank, nameVi, nameEn, sold }));
