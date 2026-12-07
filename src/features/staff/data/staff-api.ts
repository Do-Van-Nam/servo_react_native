import { z } from 'zod';

import type { HttpClient } from '@/core/network';

import { StaffDtoSchema, StaffPageDtoSchema, type StaffBodyDto } from './staff-dto';

/** Remote data source: raw endpoints, DTOs in and out. */
export const createStaffApi = (http: HttpClient) => ({
  list: (page: number, limit: number) =>
    http.get('/staff', { params: { page, limit }, schema: StaffPageDtoSchema }),
  get: (id: string) => http.get(`/staff/${encodeURIComponent(id)}`, { schema: StaffDtoSchema }),
  create: (body: StaffBodyDto) => http.post('/staff', body, { schema: StaffDtoSchema }),
  update: (id: string, body: StaffBodyDto) =>
    http.patch(`/staff/${encodeURIComponent(id)}`, body, { schema: StaffDtoSchema }),
  remove: (id: string) => http.delete(`/staff/${encodeURIComponent(id)}`, { schema: z.unknown() }),
});

export type StaffApi = ReturnType<typeof createStaffApi>;
