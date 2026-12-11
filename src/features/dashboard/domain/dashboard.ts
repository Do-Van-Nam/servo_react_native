import type { LocalizedName } from '@/core/types';

/** Today's headline numbers (M1 stat cards and table status card). */
export interface DashboardSummary {
  /** VND, integer. */
  readonly revenueToday: number;
  /** Change vs. yesterday in percent; negative when revenue dropped, null when yesterday was 0. */
  readonly revenueDeltaPct: number | null;
  readonly orderCount: number;
  /** VND, integer. */
  readonly avgPerOrder: number;
  readonly tables: TableCounts;
  readonly ticketsInKitchen: number;
  readonly readyCount: number;
}

export interface TableCounts {
  readonly total: number;
  readonly free: number;
  readonly serving: number;
  readonly billing: number;
}

export interface HourlyRevenue {
  /** Hour of day, 0–23. */
  readonly hour: number;
  /** VND, integer. */
  readonly amount: number;
}

export interface TopDish extends LocalizedName {
  readonly rank: number;
  readonly sold: number;
}

/** Share of tables in use (serving + awaiting payment), rounded to a whole percent. */
export const occupancyPct = ({ total, serving, billing }: TableCounts): number =>
  total > 0 ? Math.round(((serving + billing) / total) * 100) : 0;

/** Share of all tables in one status, rounded to a whole percent. */
export const sharePct = (count: number, total: number): number =>
  total > 0 ? Math.round((count / total) * 100) : 0;
