import { QUERY_ROOTS } from '@/core/query';

import type { DishFilter } from '../domain';

export const menuKeys = {
  all: () => [QUERY_ROOTS.menu] as const,
  categories: () => [QUERY_ROOTS.menu, 'categories'] as const,
  /** Prefix of every dish list (any filter). */
  dishLists: () => [QUERY_ROOTS.menu, 'dishes'] as const,
  dishes: (filter: DishFilter) => [QUERY_ROOTS.menu, 'dishes', filter] as const,
  dish: (id: string) => [QUERY_ROOTS.menu, 'dish', id] as const,
  stats: () => [QUERY_ROOTS.menu, 'stats'] as const,
};
