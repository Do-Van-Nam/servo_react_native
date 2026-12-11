import { createTestContainer, setupMockServer, signInAs } from '@/test';

setupMockServer();

describe('tables (mock API)', () => {
  it('lists the floor with open orders per table', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'waiter');
    const res = await container.tables.list();
    if (!res.ok) throw new Error(res.error.kind);
    expect(res.value).toHaveLength(9);
    expect(res.value[0]).toMatchObject({ id: 't1', name: 'B01', zone: 'indoor', status: 'free' });
    expect(res.value.every((t) => Number.isInteger(t.openOrders))).toBe(true);
  });

  it('creates, renames and deletes a table as a manager', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'manager');
    const created = await container.tables.save(undefined, { name: 'V01', seats: 10, zone: 'vip' });
    if (!created.ok) throw new Error(created.error.kind);
    expect(created.value).toMatchObject({ name: 'V01', status: 'free', openOrders: 0 });

    const updated = await container.tables.save(created.value.id, {
      name: 'V02',
      seats: 12,
      zone: 'vip',
    });
    expect(updated.ok && updated.value.name).toBe('V02');

    await expect(container.tables.remove(created.value.id)).resolves.toEqual({
      ok: true,
      value: undefined,
    });
  });

  it('reports a duplicate name with the field error', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'manager');
    const res = await container.tables.save(undefined, { name: 'b01', seats: 2, zone: 'indoor' });
    expect(res).toMatchObject({
      ok: false,
      error: { kind: 'conflict', code: 'TABLE_NAME_TAKEN' },
    });
  });

  it('refuses to delete a table in service', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'manager');
    const res = await container.tables.remove('t2');
    expect(res).toMatchObject({
      ok: false,
      error: { kind: 'conflict', code: 'TABLE_HAS_OPEN_ORDERS' },
    });
  });

  it('moves a serving table to awaiting payment', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'waiter');
    const list = await container.tables.list();
    if (!list.ok) throw new Error(list.error.kind);
    const serving = list.value.find((t) => t.status === 'serving');
    if (!serving) throw new Error('fixture has a serving table');
    const res = await container.tables.requestBill(serving);
    expect(res.ok && res.value.status).toBe('billing');
  });
});
