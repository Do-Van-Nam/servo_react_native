#!/usr/bin/env node
/**
 * Generates Expo Router typed routes (.expo/types/router.d.ts) without keeping a dev server up.
 * Expo only writes them from `expo start`, so start it on a spare port, wait for the file, stop.
 * Used by CI before `tsc`; locally `npm run typegen` after adding or renaming a route.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const OUT = resolve('.expo/types/router.d.ts');
const TIMEOUT_MS = 180_000;
const startedAt = Date.now();

if (existsSync(OUT)) rmSync(OUT);

// A single command string (no args array): Windows needs a shell to resolve `npx`.
const child = spawn('npx expo start --port 8099 --offline', {
  env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1' },
  stdio: 'ignore',
  shell: true,
  // Own process group on POSIX so the whole tree (shell → npx → expo) can be stopped at once.
  detached: process.platform !== 'win32',
});

const stop = (code, message) => {
  clearInterval(timer);
  // Synchronous: exiting before the kill completes would leave the dev server running.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  else process.kill(-child.pid, 'SIGTERM');
  process.stdout.write(`${message}\n`);
  process.exit(code);
};

const timer = setInterval(() => {
  if (existsSync(OUT) && statSync(OUT).size > 0) stop(0, `typed routes written to ${OUT}`);
  else if (Date.now() - startedAt > TIMEOUT_MS) stop(1, 'timed out waiting for typed routes');
}, 1000);

child.on('exit', (code) => {
  if (!existsSync(OUT)) stop(1, `expo start exited (${code}) before writing typed routes`);
});
