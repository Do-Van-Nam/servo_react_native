import { createTestContainer, HttpResponse, http, server, setupMockServer, signInAs } from '@/test';

setupMockServer();

const setup = async () => {
  const container = createTestContainer();
  const me = await signInAs(container.infra, 'manager');
  return { staff: container.staff, me };
};

describe('staff (mock API)', () => {
  it('lists a page of staff without PINs', async () => {
    const { staff } = await setup();
    const res = await staff.list(1);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.page).toBe(1);
    expect(res.value.items.length).toBeGreaterThan(0);
    expect(res.value.items[0]).not.toHaveProperty('pin');
    expect(res.value.hasMore).toBe(res.value.total > res.value.items.length);
  });

  it('creates, reads, updates and deletes a staff member', async () => {
    const { staff, me } = await setup();
    const created = await staff.save(undefined, {
      name: 'Phạm Minh Châu',
      email: 'chau@servo.vn',
      phone: '0911222333',
      role: 'waiter',
      shift: 'morning',
      pin: '5678',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const updated = await staff.save(created.value.id, { ...created.value, shift: 'evening' });
    expect(updated.ok && updated.value.shift).toBe('evening');
    const read = await staff.get(created.value.id);
    expect(read.ok && read.value.name).toBe('Phạm Minh Châu');

    expect((await staff.remove(created.value.id, me.id)).ok).toBe(true);
    const gone = await staff.get(created.value.id);
    expect(!gone.ok && gone.error.kind).toBe('notFound');
  });

  it('maps validation errors from the backend', async () => {
    const { staff } = await setup();
    server.use(
      http.post('*/staff', () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Validation failed',
            status: 400,
            code: 'VALIDATION_FAILED',
            errors: [{ path: 'phone', message: 'duplicate', code: 'custom' }],
          },
          { status: 400 },
        ),
      ),
    );
    const res = await staff.save(undefined, {
      name: 'X',
      email: 'x@servo.vn',
      phone: '0903118274',
      role: 'chef',
      shift: 'morning',
      pin: '1111',
    });
    expect(res).toMatchObject({
      ok: false,
      error: { kind: 'validation', fieldErrors: { phone: 'duplicate' } },
    });
  });

  it('is manager-only', async () => {
    const container = createTestContainer();
    await signInAs(container.infra, 'waiter');
    const res = await container.staff.list(1);
    expect(!res.ok && res.error.kind).toBe('forbidden');
  });
});
