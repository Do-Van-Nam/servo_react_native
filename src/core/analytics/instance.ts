import { isDev } from '../config/env';
import { logger } from '../logger';
import { createConsoleAnalytics, noopAnalytics, type Analytics } from './analytics';

/** Replace the non-dev branch with a real provider (Amplitude, Segment, Firebase…). */
export const analytics: Analytics = isDev ? createConsoleAnalytics(logger) : noopAnalytics;
