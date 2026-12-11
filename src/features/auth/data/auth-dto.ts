import { z } from 'zod';

import type { SessionUser, TokenPair } from '@/core/auth';
import { API_ROLES, API_SHIFTS, roleFromApi, SHIFT_HOURS, shiftFromApi } from '@/core/types';

/** `User` of the API (only the fields the app reads). */
export const ApiUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum([...API_ROLES, 'CUSTOMER']),
  shift: z.enum(API_SHIFTS).nullable(),
});
export type ApiUserDto = z.infer<typeof ApiUserSchema>;

/** `POST /auth/pin-login` (`TokenAuthResponse`): the staff member plus tokens in the body. */
export const PinLoginResponseSchema = z.object({
  user: ApiUserSchema,
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
export type PinLoginResponse = z.infer<typeof PinLoginResponseSchema>;

/** A PIN only exists on staff accounts, so `CUSTOMER` never comes back from `pin-login`. */
export const toSessionUser = (dto: ApiUserDto): SessionUser => {
  const shift = shiftFromApi(dto.shift);
  return {
    id: dto.id,
    name: dto.name,
    role: roleFromApi(dto.role === 'CUSTOMER' ? 'WAITER' : dto.role),
    shift,
    shiftHours: SHIFT_HOURS[shift],
  };
};

export const toTokenPair = (dto: PinLoginResponse): TokenPair => ({
  accessToken: dto.accessToken,
  refreshToken: dto.refreshToken,
});
