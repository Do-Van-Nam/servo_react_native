import { useSessionStore } from '@/core/auth';
import { createTestContainer, DEMO_PINS, setupMockServer } from '@/test';

setupMockServer();

describe('auth (mock API)', () => {
  it('starts the session on a correct PIN', async () => {
    const { auth, infra } = createTestContainer();
    const res = await auth.signInWithPin('waiter', DEMO_PINS.waiter);

    expect(res.ok).toBe(true);
    expect(useSessionStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { role: 'waiter' },
    });
    await expect(infra.session.getAccessToken()).resolves.toEqual(expect.any(String));
  });

  it('reports a wrong PIN, then locks the role after five attempts', async () => {
    const { auth } = createTestContainer();
    for (let i = 0; i < 4; i++) {
      await expect(auth.signInWithPin('chef', '0000')).resolves.toEqual({
        ok: false,
        error: { type: 'invalidPin' },
      });
    }
    await auth.signInWithPin('chef', '0000');
    const locked = await auth.signInWithPin('chef', DEMO_PINS.chef);
    expect(locked).toEqual({
      ok: false,
      error: { type: 'locked', retryAfterSeconds: expect.any(Number) },
    });
    expect(useSessionStore.getState().status).not.toBe('signedIn');
  });

  it('signs out locally and on the server', async () => {
    const { auth, infra } = createTestContainer();
    await auth.signInWithPin('manager', DEMO_PINS.manager);
    await auth.signOut();

    expect(useSessionStore.getState()).toMatchObject({ status: 'signedOut', user: null });
    await expect(infra.session.getAccessToken()).resolves.toBeNull();
  });
});
