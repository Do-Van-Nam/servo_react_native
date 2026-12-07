import Constants from 'expo-constants';

import { env } from '../config/env';
import { logger } from '../logger';
import { noopErrorReporter, type ErrorReporter } from './error-reporter';
import { createSentryReporter } from './sentry-reporter';

const create = (): ErrorReporter => {
  if (!env.SENTRY_DSN || process.env.NODE_ENV === 'test') {
    return {
      ...noopErrorReporter,
      captureException: (e, c) => logger.error('[error] captured', { error: e, ...c }),
    };
  }
  return createSentryReporter({
    dsn: env.SENTRY_DSN,
    environment: env.APP_ENV,
    release: Constants.expoConfig?.version,
  });
};

/** App-wide reporter (infrastructure singleton, created once at startup). */
export const errorReporter: ErrorReporter = create();
