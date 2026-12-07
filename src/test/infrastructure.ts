import { QueryClient } from '@tanstack/react-query';

import { createContainer, type Container } from '@/composition/container';
import { noopAnalytics } from '@/core/analytics/analytics';
import { createSessionManager, createTokenStore } from '@/core/auth';
import { env } from '@/core/config';
import type { Infrastructure } from '@/core/di';
import { noopErrorReporter } from '@/core/error/error-reporter';
import { silentLogger } from '@/core/logger';
import { createAxiosHttpClient } from '@/core/network';
import { createHttpDeviceRegistrar } from '@/core/notifications/device-registrar';
import { createFakeNotificationPlatform } from '@/core/notifications/fake-platform';
import { createNotificationService } from '@/core/notifications/notification-service';
import type { NotificationPlatform } from '@/core/notifications/platform';
import { createMemorySecureStorage, createMemoryStorage } from '@/core/storage';

/** Real network stack against MSW, in-memory storage, no retries / delays. */
export interface TestInfrastructureOptions extends Partial<Infrastructure> {
  /** Defaults to a FakeNotificationPlatform with permission `undetermined`. */
  notificationPlatform?: NotificationPlatform;
}

export const createTestInfrastructure = ({
  notificationPlatform,
  ...overrides
}: TestInfrastructureOptions = {}): Infrastructure => {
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
  const notifications = createNotificationService({
    platform: notificationPlatform ?? createFakeNotificationPlatform(),
    registrar: createHttpDeviceRegistrar(http),
    storage,
    logger: silentLogger,
    getRole: () => null,
    open: () => {},
    invalidate: (roots) =>
      roots.forEach((root) => void queryClient.invalidateQueries({ queryKey: [root] })),
    showInApp: () => {},
    labels: () => ({ channelDefault: '', channelOrders: '', actionView: '', actionMarkRead: '' }),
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
    notifications,
    ...overrides,
  };
};

export const createTestContainer = (options: TestInfrastructureOptions = {}): Container =>
  createContainer(createTestInfrastructure(options));
