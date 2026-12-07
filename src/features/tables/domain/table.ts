/** Dining table as the floor staff and managers see it. */
export const TABLE_STATUSES = ['free', 'serving', 'billing'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

/** Zones in display order (floor map sections). */
export const ZONES = ['indoor', 'outdoor', 'vip'] as const;
export type Zone = (typeof ZONES)[number];

export interface Table {
  readonly id: string;
  /** Short label printed on the table, e.g. "B02". Unique per restaurant. */
  readonly name: string;
  readonly seats: number;
  readonly zone: Zone;
  readonly status: TableStatus;
  /** Orders not yet paid for this table. */
  readonly openOrders: number;
}

/** Fields a manager edits (M5). */
export interface TableInput {
  readonly name: string;
  readonly seats: number;
  readonly zone: Zone;
}

export const TABLE_NAME_MAX = 10;
export const TABLE_SEATS_MIN = 1;
export const TABLE_SEATS_MAX = 30;

export const countByStatus = (tables: readonly Table[]): Record<TableStatus, number> => {
  const counts: Record<TableStatus, number> = { free: 0, serving: 0, billing: 0 };
  tables.forEach((t) => {
    counts[t.status] += 1;
  });
  return counts;
};

/** Floor map sections: zones in `ZONES` order, empty zones left out. */
export const groupByZone = (tables: readonly Table[]): { zone: Zone; tables: readonly Table[] }[] =>
  ZONES.map((zone) => ({ zone, tables: tables.filter((t) => t.zone === zone) })).filter(
    (group) => group.tables.length > 0,
  );

/** Zones that currently hold at least one table (admin subtitle). */
export const zonesInUse = (tables: readonly Table[]): Zone[] =>
  groupByZone(tables).map((g) => g.zone);

/** Only a free table can be removed; a table in service still has orders or a bill. */
export const canDeleteTable = (table: Table): boolean => table.status === 'free';

/** The waiter can flag a serving table as waiting for the bill (G4). */
export const canRequestBill = (table: Table): boolean => table.status === 'serving';
