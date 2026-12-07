import { db } from '@/mocks/db';
import { createTestContainer, setupMockServer, signInAs } from '@/test';

setupMockServer();

const setup = async () => {
  const container = createTestContainer();
  await signInAs(container.infra, 'waiter');
  return container.billing;
};

describe('billing repository (mock API)', () => {
  it('loads a table bill with lines and VND totals', async () => {
    const billing = await setup();
    const result = await billing.getBill('t3');
    if (!result.ok) throw new Error(result.error.message);
    const bill = result.value;

    expect(bill).toMatchObject({ tableId: 't3', tableName: 'B03', vatRate: 0.08 });
    expect(bill.lines.length).toBeGreaterThan(0);
    expect(bill.lines.some((l) => l.notes.includes('lessIce'))).toBe(true);
    expect(bill.total).toBe(bill.subtotal + bill.vat);
    expect(bill.vat).toBe(Math.round(bill.subtotal * 0.08));
  });

  it('marks a serving table as awaiting payment', async () => {
    const billing = await setup();
    await expect(billing.requestBill('t2')).resolves.toEqual({ ok: true, value: undefined });
    expect(db.tables.find((t) => t.id === 't2')?.status).toBe('billing');
  });

  it('collects payment, frees the table and returns the receipt', async () => {
    const billing = await setup();
    const bill = await billing.getBill('t9');
    if (!bill.ok) throw new Error(bill.error.message);

    const paid = await billing.pay(bill.value, 'transfer');
    if (!paid.ok) throw new Error(paid.error.message);
    expect(paid.value).toMatchObject({
      tableId: 't9',
      tableName: 'T03',
      method: 'transfer',
      total: bill.value.total,
      invoiceNo: expect.stringMatching(/^HD\d+$/),
    });
    expect(db.tables.find((t) => t.id === 't9')?.status).toBe('free');

    await expect(billing.getReceipt(paid.value.paymentId)).resolves.toEqual(paid);
    await expect(billing.printReceipt(paid.value.paymentId)).resolves.toMatchObject({ ok: true });
    await expect(billing.sendReceipt(paid.value.paymentId)).resolves.toMatchObject({ ok: true });
  });

  it('reports an unknown payment as notFound', async () => {
    const billing = await setup();
    const result = await billing.getReceipt('nope');
    expect(!result.ok && result.error.kind).toBe('notFound');
  });
});
