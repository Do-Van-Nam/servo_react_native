import { Component, type ErrorInfo, type ReactNode } from 'react';

import { ErrorView } from '@/design-system';

import { errorReporter } from './reporter-instance';
import { i18n } from '../i18n/language-store';

interface Props {
  children: ReactNode;
  /** Logged with the error to locate the failing screen. */
  scope?: string;
  fallback?: (reset: () => void) => ReactNode;
}
interface State {
  error: Error | null;
}

/** Catches render errors, reports them and renders a retryable fallback. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    errorReporter.captureException(error, {
      scope: this.props.scope,
      componentStack: info.componentStack,
    });
  }

  reset = () => this.setState({ error: null });

  override render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.reset);
    return (
      <ErrorView
        title={i18n.t('title', { ns: 'errors' })}
        message={i18n.t('boundary', { ns: 'errors' })}
        retryLabel={i18n.t('retry')}
        onRetry={this.reset}
      />
    );
  }
}

/**
 * Route-level boundary for Expo Router: `export { RouteErrorBoundary as ErrorBoundary }` from a
 * route/layout file. Expo Router passes `{ error, retry }`.
 */
export function RouteErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  errorReporter.captureException(error, { scope: 'route' });
  return (
    <ErrorView
      title={i18n.t('title', { ns: 'errors' })}
      message={i18n.t('boundary', { ns: 'errors' })}
      retryLabel={i18n.t('retry')}
      onRetry={() => void retry()}
    />
  );
}
