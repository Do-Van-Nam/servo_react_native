import type { Infrastructure } from '@/core/di';
import { createAuthModule } from '@/features/auth/di';
import { createBillingModule } from '@/features/billing/di';
import { createDashboardModule } from '@/features/dashboard/di';
import { createMenuModule } from '@/features/menu/di';
import { createNotificationsModule } from '@/features/notifications/di';
import { createOrdersModule } from '@/features/orders/di';
import { createStaffModule } from '@/features/staff/di';
import { createTablesModule } from '@/features/tables/di';

/**
 * Composition root: wires data sources → repositories → use cases for every feature.
 * Each feature exposes `createXModule(infra)` from `src/features/x/di.ts`.
 * Presentation reads the result through `useUseCases()` (React context), never imports data.
 */
export const createContainer = (infra: Infrastructure) => ({
  infra,
  auth: createAuthModule(infra),
  billing: createBillingModule(infra),
  dashboard: createDashboardModule(infra),
  menu: createMenuModule(infra),
  notifications: createNotificationsModule(infra),
  orders: createOrdersModule(infra),
  staff: createStaffModule(infra),
  tables: createTablesModule(infra),
});

export type Container = ReturnType<typeof createContainer>;
