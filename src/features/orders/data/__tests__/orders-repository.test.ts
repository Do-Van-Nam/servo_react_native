import { createTestContainer, HttpResponse, http, server, setupMockServer, signInAs } from '@/test';

import { addDish } from '../../domain';

setupMockServer();

const signedIn = async (role: 'waiter' | 'chef' | 'manager') => {
  const container = createTestContainer();
  await signInAs(container.infra, role);
  return container;
};

const orThrow = <T>(res: { ok: true; value: T } | { ok: false; error: { kind: string } }): T => {
  if (!res.ok) throw new Error(res.error.kind);
  return res.value;
};

describe('orders (mock API)', () => {
  it('lists active orders with table and waiter names, newest first', async () => {
    const container = await signedIn('chef');
    const list = orThrow(await container.orders.listActive());
    expect(list.map((o) => o.id)).toEqual(['o1043', 'o1042', 'o1044']);
    expect(list.every((o) => o.status !== 'served')).toBe(true);
    expect(list[1]).toMatchObject({
      number: '#1042',
      tableId: 't2',
      tableName: 'B02',
      status: 'cooking',
      items: [
        { dishId: 'd201', qty: 2, notes: ['notSpicy'], price: 185000 },
        { dishId: 'd203', qty: 1, notes: [] },
      ],
    });
    expect(list[1]?.waiterName).toEqual(expect.any(String));
  });

  it('places an order and turns a free table into serving', async () => {
    const container = await signedIn('waiter');
    const cart = addDish([], { id: 'd101', nameVi: 'Nem', nameEn: 'Rolls', price: 65000 });
    const created = orThrow(await container.orders.placeOrder('t1', cart));
    expect(created).toMatchObject({ number: '#1047', tableId: 't1', status: 'pending' });
    const tables = orThrow(await container.tables.list());
    expect(tables.find((t) => t.id === 't1')?.status).toBe('serving');
  });

  it('reports a sold-out dish as a conflict', async () => {
    const container = await signedIn('waiter');
    const cart = addDish([], { id: 'd103', nameVi: 'Gỏi', nameEn: 'Salad', price: 95000 });
    const res = await container.orders.placeOrder('t1', cart);
    expect(res).toMatchObject({ ok: false, error: { kind: 'conflict', code: 'DISH_UNAVAILABLE' } });
  });

  it('accepts, completes and serves an order', async () => {
    // Serving is a floor action (waiter / manager); a manager may also run the kitchen steps.
    const container = await signedIn('manager');
    const pending = orThrow(await container.orders.listActive()).find((o) => o.id === 'o1043');
    if (!pending) throw new Error('fixture has o1043 pending');
    const cooking = orThrow(await container.orders.apply(pending, 'accept'));
    expect(cooking.status).toBe('cooking');
    const ready = orThrow(await container.orders.apply(cooking, 'complete'));
    expect(ready.status).toBe('ready');
    const served = orThrow(await container.orders.apply(ready, 'serve'));
    expect(served.status).toBe('served');
    const active = orThrow(await container.orders.listActive());
    expect(active.some((o) => o.id === 'o1043')).toBe(false);
  });

  it('maps a server-side 409 when the order already moved on', async () => {
    const container = await signedIn('chef');
    // Stale client copy still says pending; the server already has it cooking.
    const res = await container.orders.apply({ id: 'o1042', status: 'pending' }, 'accept');
    expect(res).toMatchObject({
      ok: false,
      error: { kind: 'conflict', code: 'ORDER_INVALID_TRANSITION' },
    });
  });

  it('reads the kitchen late threshold', async () => {
    const container = await signedIn('chef');
    expect(orThrow(await container.orders.getKitchenSettings())).toEqual({
      lateThresholdMinutes: 15,
    });
  });

  it('rejects a malformed order list', async () => {
    server.use(
      http.get('*/orders', () => HttpResponse.json({ items: [{ id: 'x', status: 'lost' }] })),
    );
    const container = await signedIn('chef');
    const res = await container.orders.listActive();
    expect(res.ok).toBe(false);
  });
});
