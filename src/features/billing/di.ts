import type { Infrastructure } from '@/core/di';

import { createBillingApi } from './data/billing-api';
import { createBillingRepository } from './data/billing-repository-impl';
import { createBillingUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createBillingModule = (infra: Infrastructure) =>
  createBillingUseCases(createBillingRepository(createBillingApi(infra.http)));

export type BillingModule = ReturnType<typeof createBillingModule>;
