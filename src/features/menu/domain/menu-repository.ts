import type { AppError, Result } from '@/core/types';

import type { Category, Dish, DishDraft, DishFilter, Page } from './menu';

export interface MenuRepository {
  getCategories(): Promise<Result<readonly Category[], AppError>>;
  getDishes(filter: DishFilter, page: number, limit: number): Promise<Result<Page<Dish>, AppError>>;
  getDish(id: string): Promise<Result<Dish, AppError>>;
  createDish(draft: DishDraft): Promise<Result<Dish, AppError>>;
  updateDish(id: string, draft: DishDraft): Promise<Result<Dish, AppError>>;
  setStock(id: string, inStock: boolean): Promise<Result<Dish, AppError>>;
  deleteDish(id: string): Promise<Result<void, AppError>>;
}
