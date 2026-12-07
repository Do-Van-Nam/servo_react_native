import { SessionUserSchema, TokenPairSchema } from '@/core/auth';
import type { Infrastructure } from '@/core/di';
import type { Role } from '@/core/types';

/** Demo staff seeded in src/mocks/db.ts. */
export const DEMO_PINS: Readonly<Record<Role, string>> = {
  waiter: '1234',
  chef: '2345',
  manager: '3456',
};

const LoginSchema = TokenPairSchema.extend({ user: SessionUserSchema });

/** Signs in against the mock API, exactly like the PIN screen does. */
export const signInAs = async (infra: Infrastructure, role: Role) => {
  const res = await infra.http.post(
    '/auth/pin-login',
    { role, pin: DEMO_PINS[role] },
    { schema: LoginSchema, skipAuth: true },
  );
  if (!res.ok) throw new Error(`signInAs(${role}) failed: ${res.error.kind}`);
  const { user, ...tokens } = res.value;
  await infra.session.signIn(tokens, user);
  return user;
};
