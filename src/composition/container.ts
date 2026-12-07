import type { Infrastructure } from '@/core/di';
import { createAuthModule } from '@/features/auth/di';
import { createMenuModule } from '@/features/menu/di';
import { createNotificationsModule } from '@/features/notifications/di';

/**
 * Composition root: wires data sources → repositories → use cases for every feature.
 * Each feature exposes `createXModule(infra)` from `src/features/x/di.ts`.
 * Presentation reads the result through `useUseCases()` (React context), never imports data.
 */
export const createContainer = (infra: Infrastructure) => ({
  infra,
  auth: createAuthModule(infra),
  menu: createMenuModule(infra),
  notifications: createNotificationsModule(infra),
});

export type Container = ReturnType<typeof createContainer>;
