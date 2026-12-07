import { createTestContainer, HttpResponse, http, server, setupMockServer, signInAs } from '@/test';

setupMockServer();

describe('dashboard (mock API)', () => {
  it('maps the summary, chart and best sellers for a manager', async () => {
    const { dashboard, infra } = createTestContainer();
    await signInAs(infra, 'manager');

    const summary = await dashboard.getSummary();
    expect(summary.ok && summary.value).toMatchObject({
      revenueDeltaPct: 12,
      tables: { total: expect.any(Number), free: expect.any(Number) },
    });
    if (summary.ok) {
      const { total, free, serving, billing } = summary.value.tables;
      expect(free + serving + billing).toBe(total);
    }

    const chart = await dashboard.getRevenueByHour();
    expect(chart.ok && chart.value).toHaveLength(8);

    const top = await dashboard.getTopDishes();
    expect(top.ok && top.value[0]).toMatchObject({ rank: 1, nameVi: expect.any(String) });
  });

  it('is refused to other roles', async () => {
    const { dashboard, infra } = createTestContainer();
    await signInAs(infra, 'waiter');
    const res = await dashboard.getSummary();
    expect(!res.ok && res.error.kind).toBe('forbidden');
  });

  it('reports a malformed response', async () => {
    const { dashboard, infra } = createTestContainer();
    await signInAs(infra, 'manager');
    server.use(http.get('*/dashboard/summary', () => HttpResponse.json({ revenueToday: 'lots' })));
    const res = await dashboard.getSummary();
    expect(!res.ok && res.error.code).toBe('INVALID_RESPONSE');
  });
});
