import { createTestContainer, setupMockServer, signInAs } from '@/test';

setupMockServer();

const setup = async (role: 'manager' | 'waiter' = 'manager') => {
  const container = createTestContainer();
  await signInAs(container.infra, role);
  return container.menu;
};

describe('menu (mock API)', () => {
  it('loads categories in display order and pages through dishes of one category', async () => {
    const menu = await setup();
    const categories = await menu.getCategories();
    expect(categories.ok && categories.value[0]).toMatchObject({ id: 'starters' });

    const page = await menu.getDishes({ categoryId: 'mains' }, null);
    expect(page.ok).toBe(true);
    if (!page.ok) return;
    expect(page.value.items.length).toBeGreaterThan(0);
    expect(page.value.items.every((d) => d.categoryId === 'mains')).toBe(true);
  });

  it('creates, edits, toggles stock and deletes a dish', async () => {
    const menu = await setup();
    const created = await menu.saveDish(undefined, {
      nameVi: 'Gỏi cuốn',
      nameEn: 'Spring rolls',
      price: 55_000,
      categoryId: 'starters',
      inStock: true,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const id = created.value.id;

    const edited = await menu.saveDish(id, { ...created.value, price: 60_000 });
    expect(edited.ok && edited.value.price).toBe(60_000);

    const before = await menu.getStats();
    const soldOut = await menu.setStock(id, false);
    expect(soldOut.ok && soldOut.value.inStock).toBe(false);
    const after = await menu.getStats();
    expect(after.ok && before.ok && after.value.soldOut - before.value.soldOut).toBe(1);

    expect((await menu.deleteDish(id)).ok).toBe(true);
    expect(await menu.getDish(id)).toMatchObject({ ok: false, error: { kind: 'notFound' } });
  });

  it('refuses edits from a non-manager', async () => {
    const menu = await setup('waiter');
    const res = await menu.setStock('d201', false);
    expect(res).toMatchObject({ ok: false, error: { kind: 'forbidden' } });
  });
});
