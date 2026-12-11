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
  cursor?: string;
  limit: number;
}

const dishPath = (id: string) => `/dishes/${encodeURIComponent(id)}`;

/** Remote data source: raw endpoints, DTOs in and out. */
export const createMenuApi = (http: HttpClient) => ({
  getCategories: () => http.get('/categories', { schema: CategoryListDtoSchema }),
  getDishes: (query: DishQuery) =>
    http.get('/dishes', { schema: DishPageDtoSchema, params: { ...query } }),
  getDish: (id: string) => http.get(dishPath(id), { schema: DishDtoSchema }),
  createDish: (body: DishWriteDto) => http.post('/dishes', body, { schema: DishDtoSchema }),
  updateDish: (id: string, body: DishWriteDto) =>
    http.patch(dishPath(id), body, { schema: DishDtoSchema }),
  setStock: (id: string, inStock: boolean) =>
    http.patch(`${dishPath(id)}/stock`, { inStock }, { schema: DishDtoSchema }),
  deleteDish: (id: string) => http.delete(dishPath(id), { schema: z.unknown() }),
});

export type MenuApi = ReturnType<typeof createMenuApi>;
