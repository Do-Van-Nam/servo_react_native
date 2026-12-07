import { z } from 'zod';

import type { HttpClient } from '@/core/network';

import {
  CategoryListDtoSchema,
  DishDtoSchema,
  DishPageDtoSchema,
  type DishWriteDto,
} from './menu-dto';

export interface DishQuery {
  categoryId?: string;
  inStock?: boolean;
  page: number;
  limit: number;
}

/** Remote data source: raw endpoints, DTOs in and out. */
export const createMenuApi = (http: HttpClient) => ({
  getCategories: () => http.get('/categories', { schema: CategoryListDtoSchema }),
  getDishes: (query: DishQuery) =>
    http.get('/dishes', { schema: DishPageDtoSchema, params: { ...query } }),
  getDish: (id: string) => http.get(`/dishes/${id}`, { schema: DishDtoSchema }),
  createDish: (body: DishWriteDto) => http.post('/dishes', body, { schema: DishDtoSchema }),
  updateDish: (id: string, body: DishWriteDto) =>
    http.patch(`/dishes/${id}`, body, { schema: DishDtoSchema }),
  setStock: (id: string, inStock: boolean) =>
    http.patch(`/dishes/${id}/stock`, { inStock }, { schema: DishDtoSchema }),
  deleteDish: (id: string) => http.delete(`/dishes/${id}`, { schema: z.unknown() }),
});

export type MenuApi = ReturnType<typeof createMenuApi>;
