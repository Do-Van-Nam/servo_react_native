import type { AppError, Result } from '@/core/types';

import type { Category, Dish, DishDraft, DishFilter, Page } from './menu';

export interface MenuRepository {
  getCategories(): Promise<Result<readonly Category[], AppError>>;
  /** `cursor` null = first page. */
  getDishes(
    filter: DishFilter,
    cursor: string | null,
    limit: number,
  ): Promise<Result<Page<Dish>, AppError>>;
  /** Number of dishes matching the filter (the API has no total: walks every page). */
  countDishes(filter: DishFilter): Promise<Result<number, AppError>>;
  getDish(id: string): Promise<Result<Dish, AppError>>;
  createDish(draft: DishDraft): Promise<Result<Dish, AppError>>;
  updateDish(id: string, draft: DishDraft): Promise<Result<Dish, AppError>>;
  setStock(id: string, inStock: boolean): Promise<Result<Dish, AppError>>;
  deleteDish(id: string): Promise<Result<void, AppError>>;
}
