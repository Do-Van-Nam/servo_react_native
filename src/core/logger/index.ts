import { createConsoleLogger, silentLogger, type Logger } from './logger';
import { isProd } from '../config/env';

export type { Logger, LogLevel } from './logger';
export { createConsoleLogger, silentLogger } from './logger';

const isTest = process.env.NODE_ENV === 'test';

/** App logger: verbose in development, silent in production and tests. */
export const logger: Logger = isProd || isTest ? silentLogger : createConsoleLogger('debug');
