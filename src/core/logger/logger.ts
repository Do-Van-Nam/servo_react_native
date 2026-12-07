/* Logger is the single place allowed to write to the console. Silent in production. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(message: string, context?: unknown): void;
  info(message: string, context?: unknown): void;
  warn(message: string, context?: unknown): void;
  error(message: string, context?: unknown): void;
}

const ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

export const createConsoleLogger = (minLevel: LogLevel = 'debug'): Logger => {
  const log = (level: LogLevel, message: string, context?: unknown) => {
    if (ORDER[level] < ORDER[minLevel]) return;
    const line = `[${level.toUpperCase()}] ${message}`;
    const args = context === undefined ? [line] : [line, context];
    // Dev tooling: warn/error would trigger LogBox overlays for handled conditions, so
    // everything goes through console.log with a level prefix.
    console.log(...args);
  };
  return {
    debug: (m, c) => log('debug', m, c),
    info: (m, c) => log('info', m, c),
    warn: (m, c) => log('warn', m, c),
    error: (m, c) => log('error', m, c),
  };
};

export const silentLogger: Logger = { debug() {}, info() {}, warn() {}, error() {} };
