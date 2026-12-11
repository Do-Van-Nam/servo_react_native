import { z } from 'zod';

import type { Infrastructure } from '@/core/di';
import {
  API_ROLES,
  API_SHIFTS,
  roleFromApi,
  roleToApi,
  SHIFT_HOURS,
  shiftFromApi,
  type Role,
} from '@/core/types';

/** Demo staff seeded in src/mocks/db.ts. */
export const DEMO_PINS: Readonly<Record<Role, string>> = {
  waiter: '1234',
  chef: '2345',
  manager: '3456',
};

const LoginSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({
    id: z.string(),
    name: z.string(),
    role: z.enum(API_ROLES),
    shift: z.enum(API_SHIFTS).nullable(),
  }),
});

/** Signs in against the mock API, exactly like the PIN screen does. */
export const signInAs = async (infra: Infrastructure, role: Role) => {
  const res = await infra.http.post(
    '/auth/pin-login',
    { role: roleToApi(role), pin: DEMO_PINS[role] },
    { schema: LoginSchema, skipAuth: true },
  );
  if (!res.ok) throw new Error(`signInAs(${role}) failed: ${res.error.kind}`);
  const { user: dto, accessToken, refreshToken } = res.value;
  const shift = shiftFromApi(dto.shift);
  const user = {
    id: dto.id,
    name: dto.name,
    role: roleFromApi(dto.role),
    shift,
    shiftHours: SHIFT_HOURS[shift],
  };
  await infra.session.signIn({ accessToken, refreshToken }, user);
  return user;
};
