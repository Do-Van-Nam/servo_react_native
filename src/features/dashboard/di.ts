import type { Infrastructure } from '@/core/di';

import { createDashboardApi } from './data/dashboard-api';
import { createDashboardRepository } from './data/dashboard-repository-impl';
import { createDashboardUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createDashboardModule = (infra: Infrastructure) =>
  createDashboardUseCases(createDashboardRepository(createDashboardApi(infra.http)));

export type DashboardModule = ReturnType<typeof createDashboardModule>;
