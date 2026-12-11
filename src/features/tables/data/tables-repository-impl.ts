import { mapResult } from '@/core/types';

import { toTable, toTableInputDto } from './table-dto';

import type { TablesRepository } from '../domain';
import type { TablesApi } from './tables-api';

export const createTablesRepository = (api: TablesApi): TablesRepository => ({
  list: async () => mapResult(await api.list(), (dto) => dto.items.map(toTable)),
  create: async (input) => mapResult(await api.create(toTableInputDto(input)), toTable),
  update: async (id, input) => mapResult(await api.update(id, toTableInputDto(input)), toTable),
  remove: async (id) => mapResult(await api.remove(id), () => undefined),
  requestBill: async (id) => mapResult(await api.requestBill(id), () => undefined),
});
