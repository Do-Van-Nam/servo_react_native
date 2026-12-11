import { mapResult, ok } from '@/core/types';

import { toCategory, toDish, toDishPage, toDishWriteDto } from './menu-dto';

import type { MenuRepository } from '../domain';
import type { MenuApi } from './menu-api';

/** Largest page the API serves; used when every dish has to be walked. */
const MAX_PAGE_SIZE = 100;

export const createMenuRepository = (api: MenuApi): MenuRepository => ({
  getCategories: async () =>
    mapResult(await api.getCategories(), (dto) => dto.items.map(toCategory)),
  getDishes: async (filter, cursor, limit) =>
    mapResult(await api.getDishes({ ...filter, limit, cursor: cursor ?? undefined }), toDishPage),
  async countDishes(filter) {
    let count = 0;
    let cursor: string | undefined;
    do {
      const res = await api.getDishes({ ...filter, limit: MAX_PAGE_SIZE, cursor });
      if (!res.ok) return res;
      count += res.value.items.length;
      cursor = res.value.nextCursor ?? undefined;
    } while (cursor);
    return ok(count);
  },
  getDish: async (id) => mapResult(await api.getDish(id), toDish),
  createDish: async (draft) => mapResult(await api.createDish(toDishWriteDto(draft)), toDish),
  updateDish: async (id, draft) =>
    mapResult(await api.updateDish(id, toDishWriteDto(draft)), toDish),
  setStock: async (id, inStock) => mapResult(await api.setStock(id, inStock), toDish),
  deleteDish: async (id) => mapResult(await api.deleteDish(id), () => undefined),
});
