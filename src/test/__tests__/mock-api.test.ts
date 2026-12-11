import { z } from 'zod';

import { TokenPairSchema } from '@/core/auth';
import { API_ROLES, isOk, SHIFT_HOURS } from '@/core/types';

import { createTestInfrastructure } from '../infrastructure';
import { setupMockServer } from '../msw-lifecycle';

setupMockServer();

const LoginSchema = TokenPairSchema.extend({
  user: z.object({ id: z.string(), name: z.string(), role: z.enum(API_ROLES) }),
});
const TablesSchema = z.object({ items: z.array(z.object({ id: z.string(), name: z.string() })) });

describe('test harness against the mock API', () => {
  it('signs in with a PIN and then calls an authenticated endpoint', async () => {
    const infra = createTestInfrastructure();
    const login = await infra.http.post(
      '/auth/pin-login',
      { role: 'WAITER', pin: '1234' },
      {
        schema: LoginSchema,
        skipAuth: true,
      },
    );
    expect(isOk(login)).toBe(true);
    if (!isOk(login)) return;
    const { user, accessToken, refreshToken } = login.value;
    expect(user.role).toBe('WAITER');
    await infra.session.signIn(
      { accessToken, refreshToken },
      {
        id: user.id,
        name: user.name,
        role: 'waiter',
        shift: 'afternoon',
        shiftHours: SHIFT_HOURS.afternoon,
      },
    );

    const tables = await infra.http.get('/tables', { schema: TablesSchema });
    expect(isOk(tables) && tables.value.items).toHaveLength(9);
  });

  it('maps a wrong PIN to an unauthorized AppError with the backend code', async () => {
    const infra = createTestInfrastructure();
    const login = await infra.http.post(
      '/auth/pin-login',
      { role: 'WAITER', pin: '0000' },
      {
        schema: LoginSchema,
        skipAuth: true,
      },
    );
    expect(login).toEqual({
      ok: false,
      error: expect.objectContaining({ kind: 'unauthorized', code: 'INVALID_CREDENTIALS' }),
    });
  });

  it('rejects authenticated endpoints without a session', async () => {
    const infra = createTestInfrastructure();
    const tables = await infra.http.get('/tables', { schema: TablesSchema });
    expect(isOk(tables)).toBe(false);
  });
});
