import {
  createTestInfrastructure,
  HttpResponse,
  http,
  server,
  setupMockServer,
  signInAs,
} from '@/test';

import { createNotificationsApi } from '../notifications-api';
import { createNotificationsRepository } from '../notifications-repository-impl';

setupMockServer();

const setup = async () => {
  const infra = createTestInfrastructure();
  await signInAs(infra, 'manager');
  return createNotificationsRepository(createNotificationsApi(infra.http));
};

describe('notifications repository', () => {
  it('reads the defaults for a role', async () => {
    const repository = await setup();
    await expect(repository.getPrefs()).resolves.toEqual({
      ok: true,
      value: {
        orderReady: true,
        orderCreated: false,
        orderLate: true,
        callStaff: true,
        billRequested: true,
        reservationCreated: false,
      },
    });
  });

  it('persists changes', async () => {
    const repository = await setup();
    const next = {
      orderReady: false,
      orderCreated: true,
      orderLate: false,
      callStaff: true,
      billRequested: false,
      reservationCreated: true,
    };
    await repository.savePrefs(next);
    await expect(repository.getPrefs()).resolves.toEqual({ ok: true, value: next });
  });

  it('rejects a response that breaks the contract', async () => {
    const repository = await setup();
    server.use(
      http.get('*/me/notification-prefs', () =>
        HttpResponse.json({ items: [{ type: 'ORDER_READY' }] }),
      ),
    );
    const result = await repository.getPrefs();
    expect(result).toEqual({
      ok: false,
      error: expect.objectContaining({ kind: 'unknown', code: 'INVALID_RESPONSE' }),
    });
  });
});
