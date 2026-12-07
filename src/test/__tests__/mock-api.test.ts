import { z } from 'zod';

import { SessionUserSchema, TokenPairSchema } from '@/core/auth';
import { isOk } from '@/core/types';

import { createTestInfrastructure } from '../infrastructure';
import { setupMockServer } from '../msw-lifecycle';

setupMockServer();

const LoginSchema = TokenPairSchema.extend({ user: SessionUserSchema });
const TablesSchema = z.object({ items: z.array(z.object({ id: z.string(), name: z.string() })) });

describe('test harness against the mock API', () => {
  it('signs in with a PIN and then calls an authenticated endpoint', async () => {
    const infra = createTestInfrastructure();
    const login = await infra.http.post(
      '/auth/pin-login',
      { role: 'waiter', pin: '1234' },
      {
        schema: LoginSchema,
        skipAuth: true,
      },
    );
    expect(isOk(login)).toBe(true);
    if (!isOk(login)) return;
    const { user, ...tokens } = login.value;
    await infra.session.signIn(tokens, user);

    const tables = await infra.http.get('/tables', { schema: TablesSchema });
    expect(isOk(tables) && tables.value.items).toHaveLength(9);
  });

  it('maps a wrong PIN to an unauthorized AppError with the backend code', async () => {
    const infra = createTestInfrastructure();
    const login = await infra.http.post(
      '/auth/pin-login',
      { role: 'waiter', pin: '0000' },
      {
        schema: LoginSchema,
        skipAuth: true,
      },
    );
    expect(login).toEqual({
      ok: false,
      error: expect.objectContaining({ kind: 'unauthorized', code: 'PIN_INVALID' }),
    });
  });

  it('rejects authenticated endpoints without a session', async () => {
    const infra = createTestInfrastructure();
    const tables = await infra.http.get('/tables', { schema: TablesSchema });
    expect(isOk(tables)).toBe(false);
  });
});
