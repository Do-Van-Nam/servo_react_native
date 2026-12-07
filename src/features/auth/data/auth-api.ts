import { z } from 'zod';

import type { HttpClient } from '@/core/network';
import type { Role } from '@/core/types';

import { PinLoginResponseSchema } from './auth-dto';

/** Remote data source: raw endpoints, DTOs in and out. */
export const createAuthApi = (http: HttpClient) => ({
  pinLogin: (role: Role, pin: string) =>
    http.post('/auth/pin-login', { role, pin }, { schema: PinLoginResponseSchema, skipAuth: true }),
  logout: () => http.post('/auth/logout', {}, { schema: z.unknown() }),
});

export type AuthApi = ReturnType<typeof createAuthApi>;
