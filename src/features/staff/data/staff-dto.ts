import { z } from 'zod';

import {
  API_ROLES,
  API_SHIFTS,
  roleFromApi,
  roleToApi,
  shiftFromApi,
  shiftToApi,
  type ApiRole,
  type ApiShift,
} from '@/core/types';

import type { Staff, StaffDraft, StaffPage } from '../domain';

/** `Staff` of the API (`GET /staff`, `POST /staff`, `PATCH /staff/:id`). */
export const StaffDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role: z.enum(API_ROLES),
  shift: z.enum(API_SHIFTS).nullable(),
});
export type StaffDto = z.infer<typeof StaffDtoSchema>;

/** `GET /staff` returns every account at once (no pagination). */
export const StaffListDtoSchema = z.object({ items: z.array(StaffDtoSchema) });
export type StaffListDto = z.infer<typeof StaffListDtoSchema>;

/** Request body of POST /staff and PATCH /staff/:id. */
export interface StaffBodyDto {
  name: string;
  email: string;
  phone: string;
  role: Exclude<ApiRole, 'ADMIN'>;
  shift: ApiShift;
  pin?: string;
}

export const toStaff = (dto: StaffDto): Staff => ({
  id: dto.id,
  name: dto.name,
  email: dto.email,
  phone: dto.phone ?? '',
  role: roleFromApi(dto.role),
  shift: shiftFromApi(dto.shift),
});

/** The whole list as a single page, so the screen's paging code ends after it. */
export const toStaffPage = (dto: StaffListDto): StaffPage => ({
  items: dto.items.map(toStaff),
  page: 1,
  total: dto.items.length,
  hasMore: false,
});

export const toStaffBody = (draft: StaffDraft): StaffBodyDto => ({
  name: draft.name,
  email: draft.email,
  phone: draft.phone,
  role: roleToApi(draft.role),
  shift: shiftToApi(draft.shift),
  ...(draft.pin ? { pin: draft.pin } : {}),
});
