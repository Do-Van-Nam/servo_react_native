import { appError, err, mapResult, ok } from '@/core/types';

import { toStaff, toStaffBody, toStaffPage } from './staff-dto';

import type { StaffRepository } from '../domain';
import type { StaffApi } from './staff-api';

export const createStaffRepository = (api: StaffApi): StaffRepository => ({
  // The API returns every account at once: paging arguments are not sent.
  list: async () => mapResult(await api.list(), toStaffPage),
  // There is no `GET /staff/:id`: read the member from the list.
  async get(id) {
    const res = await api.list();
    if (!res.ok) return res;
    const dto = res.value.items.find((s) => s.id === id);
    return dto
      ? ok(toStaff(dto))
      : err(appError('notFound', 'Staff member not found', { status: 404, code: 'NOT_FOUND' }));
  },
  create: async (draft) => mapResult(await api.create(toStaffBody(draft)), toStaff),
  update: async (id, draft) => mapResult(await api.update(id, toStaffBody(draft)), toStaff),
  remove: async (id) => mapResult(await api.remove(id), () => undefined),
});
