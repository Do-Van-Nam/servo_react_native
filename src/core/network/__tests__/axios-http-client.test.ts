import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { z } from 'zod';

import { silentLogger } from '../../logger/logger';
import { createAxiosHttpClient } from '../axios-http-client';

import type { TokenProvider } from '../http-client';

const BASE = 'https://api.test.local/v1';
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const Item = z.object({ id: z.number() });

const setup = (tokens: Partial<TokenProvider> = {}) => {
  let access = 'old';
  const provider: TokenProvider = {
    getAccessToken: jest.fn(async () => access),
    refresh: jest.fn(async () => {
      access = 'new';
      return access;
    }),
    ...tokens,
  };
  const onSessionExpired = jest.fn();
  const client = createAxiosHttpClient({
    baseURL: BASE,
    timeoutMs: 1000,
    tokenProvider: provider,
    onSessionExpired,
    logger: silentLogger,
    maxRetries: 2,
    delay: async () => {},
  });
  return { client, provider, onSessionExpired };
};

describe('createAxiosHttpClient', () => {
  it('attaches the bearer token and validates the body', async () => {
    server.use(
      http.get(`${BASE}/items/1`, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer old'
          ? HttpResponse.json({ id: 1 })
          : HttpResponse.json({}, { status: 401 }),
      ),
    );
    const { client } = setup();
    await expect(client.get('/items/1', { schema: Item })).resolves.toEqual({
      ok: true,
      value: { id: 1 },
    });
  });

  it('reports a schema mismatch as INVALID_RESPONSE', async () => {
    server.use(http.get(`${BASE}/items/1`, () => HttpResponse.json({ id: 'x' })));
    const { client } = setup();
    const res = await client.get('/items/1', { schema: Item });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('INVALID_RESPONSE');
  });

  it('refreshes once for concurrent 401s and replays the requests', async () => {
    server.use(
      http.get(`${BASE}/items/:id`, ({ request, params }) =>
        request.headers.get('Authorization') === 'Bearer new'
          ? HttpResponse.json({ id: Number(params.id) })
          : HttpResponse.json({ code: 'TOKEN_EXPIRED' }, { status: 401 }),
      ),
    );
    const { client, provider } = setup();
    const results = await Promise.all(
      [1, 2, 3].map((id) => client.get(`/items/${id}`, { schema: Item })),
    );
    expect(results.map((r) => r.ok && r.value.id)).toEqual([1, 2, 3]);
    expect(provider.refresh).toHaveBeenCalledTimes(1);
  });

  it('signs out once when the refresh fails', async () => {
    server.use(http.get(`${BASE}/items/:id`, () => HttpResponse.json({}, { status: 401 })));
    const { client, onSessionExpired } = setup({ refresh: jest.fn(async () => null) });
    const [a, b] = await Promise.all([
      client.get('/items/1', { schema: Item }),
      client.get('/items/2', { schema: Item }),
    ]);
    expect(a.ok || b.ok).toBe(false);
    if (!a.ok) expect(a.error.kind).toBe('unauthorized');
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('retries idempotent requests on 5xx, not POSTs', async () => {
    let calls = 0;
    server.use(
      http.get(`${BASE}/flaky`, () => {
        calls += 1;
        return calls < 3 ? HttpResponse.json({}, { status: 503 }) : HttpResponse.json({ id: 9 });
      }),
      http.post(`${BASE}/flaky`, () => {
        calls += 1;
        return HttpResponse.json({}, { status: 503 });
      }),
    );
    const { client } = setup();
    await expect(client.get('/flaky', { schema: Item })).resolves.toEqual({
      ok: true,
      value: { id: 9 },
    });
    calls = 0;
    const post = await client.post('/flaky', {}, { schema: Item });
    expect(calls).toBe(1);
    expect(!post.ok && post.error.kind).toBe('server');
  });

  it('maps a Problem Details validation error with field details', async () => {
    server.use(
      http.post(`${BASE}/staff`, () =>
        HttpResponse.json(
          {
            type: 'urn:servo:problem:validation-failed',
            title: 'Bad Request',
            status: 400,
            detail: 'Request validation failed',
            code: 'VALIDATION_FAILED',
            errors: [
              { path: 'phone', message: 'invalid_phone', code: 'custom' },
              { path: 'phone', message: 'second message is ignored' },
              { path: '', message: 'form-level errors have no field' },
            ],
          },
          { status: 400 },
        ),
      ),
    );
    const { client } = setup();
    const res = await client.post('/staff', {}, { schema: Item });
    expect(res).toMatchObject({
      ok: false,
      error: {
        kind: 'validation',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed',
        fieldErrors: { phone: 'invalid_phone' },
      },
    });
  });

  it('maps 429 to rateLimited with the Retry-After hint', async () => {
    server.use(
      http.post(`${BASE}/limited`, () =>
        HttpResponse.json(
          {
            type: 'urn:servo:problem:rate-limited',
            title: 'Too Many Requests',
            status: 429,
            code: 'RATE_LIMITED',
          },
          { status: 429, headers: { 'Retry-After': '7' } },
        ),
      ),
    );
    const { client } = setup();
    expect(await client.post('/limited', {}, { schema: Item })).toMatchObject({
      ok: false,
      error: { kind: 'rateLimited', code: 'RATE_LIMITED', retryAfterSeconds: 7 },
    });
  });

  it('maps a dropped connection to a network error', async () => {
    server.use(http.get(`${BASE}/down`, () => HttpResponse.error()));
    const { client } = setup();
    const res = await client.get('/down', { schema: Item, retries: 0 });
    expect(!res.ok && res.error.kind).toBe('network');
  });

  it('skips auth when asked', async () => {
    server.use(
      http.post(`${BASE}/auth/pin-login`, ({ request }) =>
        HttpResponse.json({ id: request.headers.has('Authorization') ? 0 : 1 }),
      ),
    );
    const { client, provider } = setup();
    const res = await client.post('/auth/pin-login', {}, { schema: Item, skipAuth: true });
    expect(res).toEqual({ ok: true, value: { id: 1 } });
    expect(provider.getAccessToken).not.toHaveBeenCalled();
  });
});
