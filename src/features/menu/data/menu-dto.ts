import { z } from 'zod';

import type { Category, Dish, DishDraft, Page } from '../domain';

export const CategoryDtoSchema = z.object({
  id: z.string(),
  nameVi: z.string(),
  nameEn: z.string(),
  sortOrder: z.number().optional(),
});
export const CategoryListDtoSchema = z.object({ items: z.array(CategoryDtoSchema) });

export const DishDtoSchema = z.object({
  id: z.string(),
  nameVi: z.string(),
  nameEn: z.string().default(''),
  price: z.number().int().nonnegative(),
  categoryId: z.string(),
  inStock: z.boolean(),
  imageUrl: z.string().nullish(),
});
export type DishDto = z.infer<typeof DishDtoSchema>;

export const DishPageDtoSchema = z.object({
  items: z.array(DishDtoSchema),
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
});

export type DishWriteDto = Omit<DishDto, 'id' | 'imageUrl'>;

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
  imageUrl: dto.imageUrl ?? null,
});

export const toDishPage = (dto: z.infer<typeof DishPageDtoSchema>): Page<Dish> => ({
  items: dto.items.map(toDish),
  page: dto.page,
  limit: dto.limit,
  total: dto.total,
});

export const toDishWriteDto = (draft: DishDraft): DishWriteDto => ({ ...draft });
