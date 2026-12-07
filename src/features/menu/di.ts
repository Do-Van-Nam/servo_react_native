import type { Infrastructure } from '@/core/di';

import { createMenuApi } from './data/menu-api';
import { createMenuRepository } from './data/menu-repository-impl';
import { createMenuUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createMenuModule = (infra: Infrastructure) =>
  createMenuUseCases(createMenuRepository(createMenuApi(infra.http)));

export type MenuModule = ReturnType<typeof createMenuModule>;
