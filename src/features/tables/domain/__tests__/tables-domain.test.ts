import { ok, type Result, type AppError } from '@/core/types';

import {
  canDeleteTable,
  canRequestBill,
  countByStatus,
  createTablesUseCases,
  groupByZone,
  zonesInUse,
  type Table,
  type TableInput,
  type TablesRepository,
} from '..';

const table = (id: string, patch: Partial<Table> = {}): Table => ({
  id,
  name: id.toUpperCase(),
  seats: 4,
  zone: 'indoor',
  status: 'free',
  openOrders: 0,
  ...patch,
});

describe('table rules', () => {
  const tables = [
    table('a', { zone: 'outdoor', status: 'serving' }),
    table('b'),
    table('c', { status: 'billing' }),
    table('d', { zone: 'outdoor' }),
  ];

  it('counts tables by status', () => {
    expect(countByStatus(tables)).toEqual({ free: 2, serving: 1, billing: 1 });
  });

  it('groups by zone in display order and skips empty zones', () => {
    expect(groupByZone(tables).map((g) => [g.zone, g.tables.map((t) => t.id)])).toEqual([
      ['indoor', ['b', 'c']],
      ['outdoor', ['a', 'd']],
    ]);
    expect(zonesInUse(tables)).toEqual(['indoor', 'outdoor']);
  });

  it('only deletes free tables and only bills serving ones', () => {
    expect(canDeleteTable(table('x'))).toBe(true);
    expect(canDeleteTable(table('x', { status: 'serving' }))).toBe(false);
    expect(canRequestBill(table('x', { status: 'serving' }))).toBe(true);
    expect(canRequestBill(table('x', { status: 'billing' }))).toBe(false);
  });
});

describe('tables use cases', () => {
  const saved = table('n');
  const repository: jest.Mocked<TablesRepository> = {
    list: jest.fn(async (): Promise<Result<Table[], AppError>> => ok([])),
    create: jest.fn(async (_input: TableInput) => ok(saved)),
    update: jest.fn(async (_id: string, _input: TableInput) => ok(saved)),
    remove: jest.fn(async (_id: string) => ok(undefined)),
    requestBill: jest.fn(async (_id: string) => ok(undefined)),
  };
  const tables = createTablesUseCases(repository);

  beforeEach(() => jest.clearAllMocks());

  it('creates without id and updates with one, trimming the name', async () => {
    await tables.save(undefined, { name: ' B09 ', seats: 2, zone: 'vip' });
    expect(repository.create).toHaveBeenCalledWith({ name: 'B09', seats: 2, zone: 'vip' });
    await tables.save('t1', { name: 'B01', seats: 6, zone: 'indoor' });
    expect(repository.update).toHaveBeenCalledWith('t1', { name: 'B01', seats: 6, zone: 'indoor' });
  });

  it('refuses to request the bill for a table that is not serving', async () => {
    const res = await tables.requestBill(table('t1'));
    expect(res.ok).toBe(false);
    expect(repository.requestBill).not.toHaveBeenCalled();
  });
});
