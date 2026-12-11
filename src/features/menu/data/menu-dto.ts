import { z } from 'zod';

import { cursorPageSchema } from '@/core/network';

import type { Category, Dish, DishDraft, Page } from '../domain';

/** `Category` of the API. */
export const CategoryDtoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nameVi: z.string(),
  nameEn: z.string(),
  sortOrder: z.number().int(),
});
export const CategoryListDtoSchema = z.object({ items: z.array(CategoryDtoSchema) });

/** `Dish` of the API. */
export const DishDtoSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  nameVi: z.string(),
  nameEn: z.string(),
  price: z.number().int().nonnegative(),
  inStock: z.boolean(),
  featured: z.boolean(),
  imageUrl: z.string().nullable(),
});
export type DishDto = z.infer<typeof DishDtoSchema>;

/** `GET /dishes`: `{ items, nextCursor }`. */
export const DishPageDtoSchema = cursorPageSchema(DishDtoSchema);

/** Body of POST /dishes and PATCH /dishes/:id (the photo and "featured" flag are not edited here). */
export interface DishWriteDto {
  categoryId: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
}

export const toCategory = (dto: z.infer<typeof CategoryDtoSchema>): Category => ({
  id: dto.id,
  nameVi: dto.nameVi,
  nameEn: dto.nameEn,
});

export const toDish = (dto: DishDto): Dish => ({
  id: dto.id,
  nameVi: dto.nameVi,
  nameEn: dto.nameEn,
  price: dto.price,
  categoryId: dto.categoryId,
  inStock: dto.inStock,
  imageUrl: dto.imageUrl,
});

export const toDishPage = (dto: z.infer<typeof DishPageDtoSchema>): Page<Dish> => ({
  items: dto.items.map(toDish),
  nextCursor: dto.nextCursor,
});

export const toDishWriteDto = (draft: DishDraft): DishWriteDto => ({
  categoryId: draft.categoryId,
  nameVi: draft.nameVi,
  nameEn: draft.nameEn,
  price: draft.price,
  inStock: draft.inStock,
});
