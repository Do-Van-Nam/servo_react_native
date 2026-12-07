import type { AppError, Result } from '@/core/types';

import type { Staff, StaffDraft, StaffPage } from './staff';

export interface StaffRepository {
  list(page: number, limit: number): Promise<Result<StaffPage, AppError>>;
  get(id: string): Promise<Result<Staff, AppError>>;
  create(draft: StaffDraft): Promise<Result<Staff, AppError>>;
  update(id: string, draft: StaffDraft): Promise<Result<Staff, AppError>>;
  remove(id: string): Promise<Result<void, AppError>>;
}
