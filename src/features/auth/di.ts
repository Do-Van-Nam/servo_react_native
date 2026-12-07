import type { Infrastructure } from '@/core/di';

import { createAuthApi } from './data/auth-api';
import { createAuthRepository } from './data/auth-repository-impl';
import { createAuthUseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createAuthModule = (infra: Infrastructure) =>
  createAuthUseCases(createAuthRepository(createAuthApi(infra.http), infra.session));

export type AuthModule = ReturnType<typeof createAuthModule>;
