import { appError, err, type AppError, type Result } from '@/core/types';

import type { Staff, StaffDraft, StaffPage } from './staff';
import type { StaffRepository } from './staff-repository';

export const STAFF_PAGE_SIZE = 20;

export const SELF_DELETE = 'SELF_DELETE';

export interface StaffUseCases {
  list(page: number): Promise<Result<StaffPage, AppError>>;
  get(id: string): Promise<Result<Staff, AppError>>;
  /** Creates when `id` is undefined, updates otherwise. */
  save(id: string | undefined, draft: StaffDraft): Promise<Result<Staff, AppError>>;
  /** Deletes a staff member; a manager can never delete their own account. */
  remove(id: string, currentUserId: string | undefined): Promise<Result<void, AppError>>;
}

export const canDeleteStaff = (id: string, currentUserId: string | undefined): boolean =>
  id !== currentUserId;

export const createStaffUseCases = (repository: StaffRepository): StaffUseCases => ({
  list: (page) => repository.list(page, STAFF_PAGE_SIZE),
  get: (id) => repository.get(id),
  save: (id, draft) => (id ? repository.update(id, draft) : repository.create(draft)),
  remove: async (id, currentUserId) =>
    canDeleteStaff(id, currentUserId)
      ? repository.remove(id)
      : err(appError('conflict', 'Cannot delete yourself', { code: SELF_DELETE })),
});
