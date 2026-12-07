import * as Sentry from '@sentry/react-native';

import type { ErrorReporter } from './error-reporter';

export interface SentryOptions {
  dsn: string;
  environment: string;
  release?: string;
}

export const createSentryReporter = (o: SentryOptions): ErrorReporter => {
  Sentry.init({
    dsn: o.dsn,
    environment: o.environment,
    release: o.release,
    tracesSampleRate: o.environment === 'production' ? 0.1 : 1,
    sendDefaultPii: false,
  });
  return {
    captureException: (error, context) => void Sentry.captureException(error, { extra: context }),
    captureMessage: (message, context) => void Sentry.captureMessage(message, { extra: context }),
    setUser: (user) => Sentry.setUser(user ? { id: user.id, segment: user.role } : null),
    addBreadcrumb: (category, message, data) => Sentry.addBreadcrumb({ category, message, data }),
  };
};
