import type { Infrastructure } from '@/core/di';

import { createStaffApi } from './data/staff-api';
import { createStaffRepository } from './data/staff-repository-impl';
import { createStaffUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createStaffModule = (infra: Infrastructure) =>
  createStaffUseCases(createStaffRepository(createStaffApi(infra.http)));

export type StaffModule = ReturnType<typeof createStaffModule>;
