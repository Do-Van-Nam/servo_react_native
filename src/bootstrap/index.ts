/*
 * Side effects that must run before any screen module is evaluated (imported first by index.ts).
 * Keep this synchronous.
 */
import '@/design-system/theme/unistyles';

import { env } from '@/core/config/env';
import type * as MockServer from '@/mocks/native';

if (env.USE_MOCK_API) {
  // Lazy require keeps MSW out of the startup path when the real API is used.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { startMockServer } = require('@/mocks/native') as typeof MockServer;
  startMockServer();
}
