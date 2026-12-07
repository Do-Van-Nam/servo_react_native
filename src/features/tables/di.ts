import type { Infrastructure } from '@/core/di';

import { createTablesApi } from './data/tables-api';
import { createTablesRepository } from './data/tables-repository-impl';
import { createTablesUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createTablesModule = (infra: Infrastructure) =>
  createTablesUseCases(createTablesRepository(createTablesApi(infra.http)));

export type TablesModule = ReturnType<typeof createTablesModule>;
