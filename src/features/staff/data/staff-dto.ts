import { z } from 'zod';

import { pageSchema } from '@/core/network';
import { ROLES } from '@/core/types';

import { SHIFTS, type Staff, type StaffDraft, type StaffPage } from '../domain';

export const StaffDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  role: z.enum(ROLES),
  shift: z.enum(SHIFTS),
});
export type StaffDto = z.infer<typeof StaffDtoSchema>;

export const StaffPageDtoSchema = pageSchema(StaffDtoSchema);
export type StaffPageDto = z.infer<typeof StaffPageDtoSchema>;

/** Request body of POST /staff and PATCH /staff/:id. */
export interface StaffBodyDto {
  name: string;
  phone: string;
  role: StaffDto['role'];
  shift: StaffDto['shift'];
  pin?: string;
}

export const toStaff = (dto: StaffDto): Staff => ({ ...dto });

export const toStaffPage = (dto: StaffPageDto): StaffPage => ({
  items: dto.items.map(toStaff),
  page: dto.page,
  total: dto.total,
  hasMore: dto.page * dto.limit < dto.total,
});

export const toStaffBody = (draft: StaffDraft): StaffBodyDto => ({
  name: draft.name,
  phone: draft.phone,
  role: draft.role,
  shift: draft.shift,
  ...(draft.pin ? { pin: draft.pin } : {}),
});
