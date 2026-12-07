import type { AppError, Result } from '@/core/types';

import type { Table, TableInput } from './table';

export interface TablesRepository {
  list(): Promise<Result<Table[], AppError>>;
  create(input: TableInput): Promise<Result<Table, AppError>>;
  update(id: string, input: TableInput): Promise<Result<Table, AppError>>;
  remove(id: string): Promise<Result<void, AppError>>;
  requestBill(id: string): Promise<Result<Table, AppError>>;
}
