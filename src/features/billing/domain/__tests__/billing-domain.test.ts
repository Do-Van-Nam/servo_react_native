import { ok } from '@/core/types';

import {
  billableTables,
  computeTotals,
  createBillingUseCases,
  pickBillTable,
  shouldRequestBill,
  type Bill,
  type BillableTable,
  type BillingRepository,
  type PaymentMethod,
  type Receipt,
} from '..';

const tables: BillableTable[] = [
  { id: 't1', name: 'B01', status: 'free' },
  { id: 't2', name: 'B02', status: 'serving' },
  { id: 't3', name: 'B03', status: 'billing' },
];

describe('bill math', () => {
  it('sums lines and rounds VAT to the đồng', () => {
    expect(
      computeTotals(
        [
          { qty: 2, price: 185_000 },
          { qty: 1, price: 33_333 },
        ],
        0.08,
      ),
    ).toEqual({ subtotal: 403_333, vat: 32_267, total: 435_600 });
  });

  it('is zero for an empty bill', () => {
    expect(computeTotals([], 0.08)).toEqual({ subtotal: 0, vat: 0, total: 0 });
  });
});

describe('choosing the table to bill', () => {
  it('lists every table that is not free', () => {
    expect(billableTables(tables).map((t) => t.id)).toEqual(['t2', 't3']);
  });

  it('prefers the requested table, then one awaiting payment, then one in service', () => {
    expect(pickBillTable(tables, 't2')?.id).toBe('t2');
    expect(pickBillTable(tables, 't1')?.id).toBe('t3');
    expect(pickBillTable(tables)?.id).toBe('t3');
    expect(pickBillTable(tables.slice(0, 2))?.id).toBe('t2');
    expect(pickBillTable([tables[0] as BillableTable])).toBeUndefined();
  });

  it('asks for the bill only for tables still in service (G4)', () => {
    expect(tables.map(shouldRequestBill)).toEqual([false, true, false]);
  });
});

describe('billing use cases', () => {
  const receipt: Receipt = {
    paymentId: 'p1',
    invoiceNo: 'HD7442',
    tableId: 't3',
    tableName: 'B03',
    method: 'cash',
    total: 100,
    paidAt: '2026-12-07T10:00:00.000Z',
  };
  const repository: jest.Mocked<BillingRepository> = {
    getBill: jest.fn(),
    requestBill: jest.fn(),
    pay: jest.fn(async (_tableId: string, _method: PaymentMethod) => ok(receipt)),
    getReceipt: jest.fn(),
    printReceipt: jest.fn(),
    sendReceipt: jest.fn(),
  };
  const billing = createBillingUseCases(repository);
  const bill = (lines: Bill['lines']): Bill => ({
    tableId: 't3',
    tableName: 'B03',
    lines,
    vatRate: 0.08,
    ...computeTotals(lines, 0.08),
  });

  beforeEach(() => jest.clearAllMocks());

  it('refuses to collect an empty bill without calling the backend', async () => {
    const result = await billing.pay(bill([]), 'cash');
    expect(!result.ok && result.error.code).toBe('EMPTY_BILL');
    expect(repository.pay).not.toHaveBeenCalled();
  });

  it('pays the whole bill of the table', async () => {
    const line = { dishId: 'd1', nameVi: 'Phở', nameEn: 'Pho', qty: 1, price: 100, notes: [] };
    await expect(billing.pay(bill([line]), 'card')).resolves.toEqual(ok(receipt));
    expect(repository.pay).toHaveBeenCalledWith('t3', 'card');
  });
});
