import { analytics, type Analytics } from '../analytics';
import {
  createRefreshTokens,
  createSessionManager,
  createTokenStore,
  type SessionManager,
} from '../auth';
import { CONSTANTS } from '../config/constants';
import { env, type Env } from '../config/env';
import { errorReporter, type ErrorReporter } from '../error';
import { logger, type Logger } from '../logger';
import { createAxiosHttpClient, type HttpClient } from '../network';
import {
  createAppNotificationService,
  createExpoNotificationPlatform,
  type NotificationService,
} from '../notifications';
import { createQueryClient } from '../query';
import { appStorage, createSecureStorage, type KeyValueStorage } from '../storage';

import type { QueryClient } from '@tanstack/react-query';

/** Shared infrastructure handed to every feature module. */
export interface Infrastructure {
  env: Env;
  logger: Logger;
  storage: KeyValueStorage;
  session: SessionManager;
  http: HttpClient;
  queryClient: QueryClient;
  analytics: Analytics;
  errorReporter: ErrorReporter;
  notifications: NotificationService;
}

export const createInfrastructure = (): Infrastructure => {
  const tokenStore = createTokenStore(createSecureStorage());
  const session = createSessionManager({
    tokenStore,
    storage: appStorage,
    logger,
    refreshTokens: createRefreshTokens(env.API_URL, env.API_TIMEOUT_MS),
  });
  const http = createAxiosHttpClient({
    baseURL: env.API_URL,
    timeoutMs: env.API_TIMEOUT_MS,
    tokenProvider: session,
    onSessionExpired: () => void session.signOut('expired'),
    logger,
    maxRetries: CONSTANTS.HTTP_MAX_RETRIES,
  });
  const queryClient = createQueryClient();
  const notifications = createAppNotificationService({
    platform: createExpoNotificationPlatform(logger),
    http,
    storage: appStorage,
    logger,
    queryClient,
    session,
  });
  session.onSignOut(() => queryClient.clear());
  return {
    env,
    logger,
    storage: appStorage,
    session,
    http,
    queryClient,
    analytics,
    errorReporter,
    notifications,
  };
};
