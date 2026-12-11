import { z } from 'zod';

import type { HttpClient } from '@/core/network';

import { StaffDtoSchema, StaffListDtoSchema, type StaffBodyDto } from './staff-dto';

const path = (id: string) => `/staff/${encodeURIComponent(id)}`;

/** Remote data source: raw endpoints, DTOs in and out. */
export const createStaffApi = (http: HttpClient) => ({
  list: () => http.get('/staff', { schema: StaffListDtoSchema }),
  create: (body: StaffBodyDto) => http.post('/staff', body, { schema: StaffDtoSchema }),
  update: (id: string, body: StaffBodyDto) =>
    http.patch(path(id), body, { schema: StaffDtoSchema }),
  remove: (id: string) => http.delete(path(id), { schema: z.unknown() }),
});

export type StaffApi = ReturnType<typeof createStaffApi>;
