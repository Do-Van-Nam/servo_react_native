import type { Logger } from '../logger/logger';

export type AnalyticsProps = Record<string, string | number | boolean | null | undefined>;

/** Product analytics abstraction. Console in development, no-op elsewhere until a provider is chosen. */
export interface Analytics {
  screen(name: string, props?: AnalyticsProps): void;
  track(event: string, props?: AnalyticsProps): void;
  identify(userId: string | null, traits?: AnalyticsProps): void;
}

export const createConsoleAnalytics = (logger: Logger): Analytics => ({
  screen: (name, props) => logger.debug(`[analytics] screen ${name}`, props),
  track: (event, props) => logger.debug(`[analytics] track ${event}`, props),
  identify: (userId, traits) =>
    logger.debug(`[analytics] identify ${userId ?? '(anonymous)'}`, traits),
});

export const noopAnalytics: Analytics = { screen() {}, track() {}, identify() {} };
