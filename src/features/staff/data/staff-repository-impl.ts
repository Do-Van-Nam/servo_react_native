import { mapResult } from '@/core/types';

import { toStaff, toStaffBody, toStaffPage } from './staff-dto';

import type { StaffRepository } from '../domain';
import type { StaffApi } from './staff-api';

export const createStaffRepository = (api: StaffApi): StaffRepository => ({
  list: async (page, limit) => mapResult(await api.list(page, limit), toStaffPage),
  get: async (id) => mapResult(await api.get(id), toStaff),
  create: async (draft) => mapResult(await api.create(toStaffBody(draft)), toStaff),
  update: async (id, draft) => mapResult(await api.update(id, toStaffBody(draft)), toStaff),
  remove: async (id) => mapResult(await api.remove(id), () => undefined),
});
