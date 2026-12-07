/** Minimal table shape billing needs (structurally matches the tables feature's `Table`). */
export interface BillableTable {
  readonly id: string;
  readonly name: string;
  readonly status: 'free' | 'serving' | 'billing';
}

/** Tables that have something to pay for: everything that is not free, in floor order. */
export const billableTables = <T extends BillableTable>(tables: readonly T[]): T[] =>
  tables.filter((t) => t.status !== 'free');

/**
 * Table W4 opens on: the requested one if it is still billable, otherwise the first table
 * waiting for payment, then the first one in service (design `billId()`).
 */
export const pickBillTable = <T extends BillableTable>(
  tables: readonly T[],
  requestedId?: string,
): T | undefined => {
  const billable = billableTables(tables);
  return (
    billable.find((t) => t.id === requestedId) ??
    billable.find((t) => t.status === 'billing') ??
    billable[0]
  );
};

/** Opening the bill of a table still in service moves it to "awaiting payment" (G4). */
export const shouldRequestBill = (table: BillableTable): boolean => table.status === 'serving';
