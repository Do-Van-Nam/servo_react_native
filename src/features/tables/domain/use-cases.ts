import { appError, err, mapResult, type AppError, type Result } from '@/core/types';

import { canRequestBill, type Table, type TableInput } from './table';

import type { TablesRepository } from './tables-repository';

export interface TablesUseCases {
  list(): Promise<Result<Table[], AppError>>;
  /** Creates the table when `id` is undefined, updates it otherwise. */
  save(id: string | undefined, input: TableInput): Promise<Result<Table, AppError>>;
  remove(id: string): Promise<Result<void, AppError>>;
  /** Marks a serving table as awaiting payment. */
  requestBill(table: Table): Promise<Result<Table, AppError>>;
}

export const createTablesUseCases = (repository: TablesRepository): TablesUseCases => ({
  list: () => repository.list(),
  save: (id, input) => {
    const clean = { ...input, name: input.name.trim() };
    return id ? repository.update(id, clean) : repository.create(clean);
  },
  remove: (id) => repository.remove(id),
  requestBill: async (table) => {
    if (!canRequestBill(table)) {
      return err(
        appError('conflict', 'Only a serving table can ask for the bill', {
          code: 'TABLE_NOT_SERVING',
        }),
      );
    }
    // The API moves the table to BILLING and answers with the bill.
    return mapResult(await repository.requestBill(table.id), (): Table => ({
      ...table,
      status: 'billing',
    }));
  },
});
