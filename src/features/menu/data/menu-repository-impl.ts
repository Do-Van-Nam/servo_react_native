import { mapResult } from '@/core/types';

import { toCategory, toDish, toDishPage, toDishWriteDto } from './menu-dto';

import type { MenuRepository } from '../domain';
import type { MenuApi } from './menu-api';

export const createMenuRepository = (api: MenuApi): MenuRepository => ({
  getCategories: async () =>
    mapResult(await api.getCategories(), (dto) => dto.items.map(toCategory)),
  getDishes: async (filter, page, limit) =>
    mapResult(await api.getDishes({ ...filter, page, limit }), toDishPage),
  getDish: async (id) => mapResult(await api.getDish(id), toDish),
  createDish: async (draft) => mapResult(await api.createDish(toDishWriteDto(draft)), toDish),
  updateDish: async (id, draft) =>
    mapResult(await api.updateDish(id, toDishWriteDto(draft)), toDish),
  setStock: async (id, inStock) => mapResult(await api.setStock(id, inStock), toDish),
  deleteDish: async (id) => mapResult(await api.deleteDish(id), () => undefined),
});
