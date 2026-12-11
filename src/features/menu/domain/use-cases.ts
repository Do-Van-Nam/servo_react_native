import { mapResult, type AppError, type Result } from '@/core/types';

import type { Category, Dish, DishDraft, DishFilter, Page } from './menu';
import type { MenuRepository } from './menu-repository';

/** Page size of the dish lists (manager menu, waiter order screen). */
export const DISH_PAGE_SIZE = 20;

export interface MenuStats {
  readonly total: number;
  readonly soldOut: number;
}

export interface MenuUseCases {
  getCategories(): Promise<Result<readonly Category[], AppError>>;
  /** `cursor` null = first page. */
  getDishes(filter: DishFilter, cursor: string | null): Promise<Result<Page<Dish>, AppError>>;
  getDish(id: string): Promise<Result<Dish, AppError>>;
  /** Counts for the menu header ("12 món · 2 hết hàng"). */
  getStats(): Promise<Result<MenuStats, AppError>>;
  /** Creates when `id` is undefined, updates otherwise. */
  saveDish(id: string | undefined, draft: DishDraft): Promise<Result<Dish, AppError>>;
  setStock(id: string, inStock: boolean): Promise<Result<Dish, AppError>>;
  deleteDish(id: string): Promise<Result<void, AppError>>;
}

export const createMenuUseCases = (repository: MenuRepository): MenuUseCases => ({
  getCategories: () => repository.getCategories(),
  getDishes: (filter, cursor) => repository.getDishes(filter, cursor, DISH_PAGE_SIZE),
  getDish: (id) => repository.getDish(id),
  async getStats() {
    const [all, soldOut] = await Promise.all([
      repository.countDishes({}),
      repository.countDishes({ inStock: false }),
    ]);
    if (!all.ok) return all;
    return mapResult(soldOut, (count) => ({ total: all.value, soldOut: count }));
  },
  saveDish: (id, draft) =>
    id === undefined ? repository.createDish(draft) : repository.updateDish(id, draft),
  setStock: (id, inStock) => repository.setStock(id, inStock),
  deleteDish: (id) => repository.deleteDish(id),
});
