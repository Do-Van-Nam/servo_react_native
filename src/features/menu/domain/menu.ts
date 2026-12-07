import type { Language } from '@/core/types';
import { localizedName } from '@/core/utils';

export interface Category {
  readonly id: string;
  readonly nameVi: string;
  readonly nameEn: string;
}

export interface Dish {
  readonly id: string;
  readonly nameVi: string;
  readonly nameEn: string;
  /** VND, integer. */
  readonly price: number;
  readonly categoryId: string;
  readonly inStock: boolean;
  /** Optional photo; the UI falls back to the design's "ẢNH" placeholder (G8). */
  readonly imageUrl: string | null;
}

/** Editable fields of a dish (create / update). */
export interface DishDraft {
  readonly nameVi: string;
  readonly nameEn: string;
  readonly price: number;
  readonly categoryId: string;
  readonly inStock: boolean;
}

export interface DishFilter {
  readonly categoryId?: string;
  readonly inStock?: boolean;
}

/** One page of a paginated list (`page` starts at 1). */
export interface Page<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
}

export const hasNextPage = (p: Page<unknown>): boolean => p.page * p.limit < p.total;

/** Dish name in the UI language (falls back to Vietnamese when there is no English name). */
export const dishName = (dish: Pick<Dish, 'nameVi' | 'nameEn'>, lang: Language): string =>
  localizedName(dish, lang);

export const categoryName = (category: Category | undefined, lang: Language): string =>
  category ? localizedName(category, lang) : '';

export const toDraft = (dish: Dish): DishDraft => ({
  nameVi: dish.nameVi,
  nameEn: dish.nameEn,
  price: dish.price,
  categoryId: dish.categoryId,
  inStock: dish.inStock,
});

export const withStock = (dish: Dish, inStock: boolean): Dish => ({ ...dish, inStock });
