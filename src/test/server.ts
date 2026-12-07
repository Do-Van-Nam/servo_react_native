import { setupServer } from 'msw/node';

import { env } from '@/core/config';
import { createHandlers } from '@/mocks/handlers';

/** MSW node server running the same handlers as the in-app mock API, without latency. */
export const server = setupServer(...createHandlers({ baseUrl: env.API_URL, latencyMs: 0 }));

export { http, HttpResponse } from 'msw';
