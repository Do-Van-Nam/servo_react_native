import { z } from 'zod';

import { cursorPageSchema } from '@/core/network';

import type { DashboardSummary, HourlyRevenue, TopDish } from '../domain';

const money = z.number().int().nonnegative();
const count = z.number().int().nonnegative();

/** `GET /dashboard/summary` (only the fields the app reads). */
export const DashboardSummaryDtoSchema = z.object({
  revenueToday: money,
  /** Null when yesterday had no revenue. */
  revenueDeltaPct: z.number().nullable(),
  ordersToday: count,
  avgOrderValue: money,
  ordersInKitchen: count,
});
export type DashboardSummaryDto = z.infer<typeof DashboardSummaryDtoSchema>;

/** `GET /dashboard/tables`: tables per status. */
export const TableBreakdownDtoSchema = z.object({
  counts: z.object({ FREE: count, SERVING: count, BILLING: count }).partial(),
  total: count,
});
export type TableBreakdownDto = z.infer<typeof TableBreakdownDtoSchema>;

/** `GET /orders?status=READY`: only the number of orders waiting on the pass is read. */
export const ReadyOrdersDtoSchema = cursorPageSchema(z.object({ id: z.string() }));

/** `GET /dashboard/revenue-by-hour`: hour buckets keyed `"0"`–`"23"`. */
export const RevenueByHourDtoSchema = z.object({
  points: z.array(z.object({ key: z.string(), revenue: money })),
});

/** `GET /dashboard/top-dishes`: best sellers today, best first. */
export const TopDishesDtoSchema = z.object({
  items: z.array(z.object({ nameVi: z.string(), nameEn: z.string(), sold: count })),
});

export const toDashboardSummary = (
  summary: DashboardSummaryDto,
  tables: TableBreakdownDto,
  readyCount: number,
): DashboardSummary => ({
  revenueToday: summary.revenueToday,
  revenueDeltaPct: summary.revenueDeltaPct,
  orderCount: summary.ordersToday,
  avgPerOrder: summary.avgOrderValue,
  tables: {
    total: tables.total,
    free: tables.counts.FREE ?? 0,
    serving: tables.counts.SERVING ?? 0,
    billing: tables.counts.BILLING ?? 0,
  },
  ticketsInKitchen: summary.ordersInKitchen,
  readyCount,
});

export const toHourlyRevenue = (dto: z.infer<typeof RevenueByHourDtoSchema>): HourlyRevenue[] =>
  dto.points
    .map(({ key, revenue }) => ({ hour: Number(key), amount: revenue }))
    .filter(({ hour }) => Number.isInteger(hour) && hour >= 0 && hour <= 23);

export const toTopDishes = (dto: z.infer<typeof TopDishesDtoSchema>, limit: number): TopDish[] =>
  dto.items
    .slice(0, limit)
    .map(({ nameVi, nameEn, sold }, i) => ({ rank: i + 1, nameVi, nameEn, sold }));
