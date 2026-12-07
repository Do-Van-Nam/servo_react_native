import { QueryClient } from '@tanstack/react-query';

import { noopAnalytics } from '@/core/analytics/analytics';
import { createSessionManager, createTokenStore } from '@/core/auth';
import { env } from '@/core/config';
import { createContainer, type Container } from '@/core/di/container';
import type { Infrastructure } from '@/core/di/infrastructure';
import { noopErrorReporter } from '@/core/error/error-reporter';
import { silentLogger } from '@/core/logger';
import { createAxiosHttpClient } from '@/core/network';
import { createMemorySecureStorage, createMemoryStorage } from '@/core/storage';

/** Real network stack against MSW, in-memory storage, no retries / delays. */
export const createTestInfrastructure = (
  overrides: Partial<Infrastructure> = {},
): Infrastructure => {
  const storage = createMemoryStorage();
  const tokenStore = createTokenStore(createMemorySecureStorage());
  const session = createSessionManager({
    tokenStore,
    storage,
    logger: silentLogger,
    refreshTokens: async () => null,
  });
  const http = createAxiosHttpClient({
    baseURL: env.API_URL,
    timeoutMs: env.API_TIMEOUT_MS,
    tokenProvider: session,
    onSessionExpired: () => void session.signOut('expired'),
    logger: silentLogger,
    maxRetries: 0,
    delay: async () => {},
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  return {
    env,
    logger: silentLogger,
    storage,
    session,
    http,
    queryClient,
    analytics: noopAnalytics,
    errorReporter: noopErrorReporter,
    ...overrides,
  };
};

export const createTestContainer = (overrides: Partial<Infrastructure> = {}): Container =>
  createContainer(createTestInfrastructure(overrides));
