import { z } from 'zod';

import type { HttpClient } from '@/core/network';
import { roleToApi, type Role } from '@/core/types';

import { PinLoginResponseSchema } from './auth-dto';

/** Remote data source: raw endpoints, DTOs in and out. */
export const createAuthApi = (http: HttpClient) => ({
  pinLogin: (role: Role, pin: string) =>
    http.post(
      '/auth/pin-login',
      { role: roleToApi(role), pin },
      { schema: PinLoginResponseSchema, skipAuth: true },
    ),
  /** Revokes the refresh token (the app holds it: there is no cookie to read it from). */
  logout: (refreshToken: string | null) =>
    http.post('/auth/logout', refreshToken ? { refreshToken } : {}, { schema: z.unknown() }),
});

export type AuthApi = ReturnType<typeof createAuthApi>;
