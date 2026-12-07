import { afterAll, afterEach, beforeAll } from '@jest/globals';

import { useSessionStore } from '@/core/auth';
import { resetDb } from '@/mocks/db';

import { server } from './server';

/** Call at the top of a test file that talks to the mock API. Resets data and the session. */
export const setupMockServer = (): void => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    server.resetHandlers();
    resetDb();
    useSessionStore.setState({ status: 'restoring', user: null });
  });
  afterAll(() => server.close());
};
