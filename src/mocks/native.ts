import { setupServer } from 'msw/native';

import { env } from '@/core/config/env';
import { logger } from '@/core/logger';

import { createHandlers } from './handlers';

/** Starts the in-app mock backend (EXPO_PUBLIC_USE_MOCK_API=true). */
export const startMockServer = (): void => {
  const server = setupServer(...createHandlers({ baseUrl: env.API_URL, latencyMs: 350 }));
  server.listen({ onUnhandledRequest: 'bypass' });
  logger.info(`[mock] MSW mock API enabled for ${env.API_URL}`);
};
