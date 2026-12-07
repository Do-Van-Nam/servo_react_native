import { afterAll, afterEach, beforeAll } from '@jest/globals';

import { resetDb } from '@/mocks/db';

import { server } from './server';

/** Call at the top of a test file that talks to the mock API. */
export const setupMockServer = (): void => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    server.resetHandlers();
    resetDb();
  });
  afterAll(() => server.close());
};
