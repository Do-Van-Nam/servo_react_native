import { appError, ok, type Role } from '@/core/types';

import {
  appendDigit,
  createAuthUseCases,
  DEFAULT_LOCK_SECONDS,
  isCompletePin,
  toSignInFailure,
  type AuthRepository,
} from '..';

describe('PIN rules', () => {
  it('accepts exactly four digits', () => {
    expect(isCompletePin('1234')).toBe(true);
    expect(isCompletePin('123')).toBe(false);
    expect(isCompletePin('12a4')).toBe(false);
    expect(isCompletePin('12345')).toBe(false);
  });

  it('appends digits up to the PIN length only', () => {
    expect(appendDigit('12', '3')).toBe('123');
    expect(appendDigit('1234', '5')).toBe('1234');
    expect(appendDigit('12', 'x')).toBe('12');
  });

  it('classifies sign-in errors for the PIN screen', () => {
    expect(toSignInFailure(appError('unauthorized', 'x', { code: 'INVALID_CREDENTIALS' }))).toEqual(
      {
        type: 'invalidPin',
      },
    );
    expect(
      toSignInFailure(
        appError('rateLimited', 'x', { code: 'RATE_LIMITED', retryAfterSeconds: 12 }),
      ),
    ).toEqual({ type: 'locked', retryAfterSeconds: 12 });
    expect(toSignInFailure(appError('rateLimited', 'x'))).toEqual({
      type: 'locked',
      retryAfterSeconds: DEFAULT_LOCK_SECONDS,
    });
    const network = appError('network', 'offline');
    expect(toSignInFailure(network)).toEqual({ type: 'error', error: network });
  });
});

describe('auth use cases', () => {
  const repository: jest.Mocked<AuthRepository> = {
    signInWithPin: jest.fn(async (_role: Role, _pin: string) => ok(undefined)),
    signOut: jest.fn(async () => {}),
  };
  const auth = createAuthUseCases(repository);

  beforeEach(() => jest.clearAllMocks());

  it('does not call the backend with an incomplete PIN', async () => {
    const res = await auth.signInWithPin('waiter', '12');
    expect(res.ok).toBe(false);
    expect(repository.signInWithPin).not.toHaveBeenCalled();
  });

  it('signs in with a complete PIN', async () => {
    await expect(auth.signInWithPin('chef', '2345')).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    expect(repository.signInWithPin).toHaveBeenCalledWith('chef', '2345');
  });
});
