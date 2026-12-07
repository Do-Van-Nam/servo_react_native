import type { Infrastructure } from '@/core/di';

import { createOrdersApi } from './data/orders-api';
import { createOrdersRepository } from './data/orders-repository-impl';
import { createOrdersUseCases } from './domain';
import { cartActions } from './presentation/store/cart-store';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const createOrdersModule = (infra: Infrastructure) => {
  // Carts belong to the signed-in waiter: drop the in-memory copy too (MMKV is wiped by core).
  infra.session.onSignOut(() => {
    cartActions.reset();
  });
  return createOrdersUseCases(createOrdersRepository(createOrdersApi(infra.http)));
};

export type OrdersModule = ReturnType<typeof createOrdersModule>;
