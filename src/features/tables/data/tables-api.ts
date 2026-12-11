import { z } from 'zod';

import type { HttpClient } from '@/core/network';

import { TableDtoSchema, TableListDtoSchema, type TableInputDto } from './table-dto';

const path = (id: string) => `/tables/${encodeURIComponent(id)}`;

/** Remote data source: raw endpoints, DTOs in and out. */
export const createTablesApi = (http: HttpClient) => ({
  list: () => http.get('/tables', { schema: TableListDtoSchema }),
  create: (body: TableInputDto) => http.post('/tables', body, { schema: TableDtoSchema }),
  update: (id: string, body: TableInputDto) =>
    http.patch(path(id), body, { schema: TableDtoSchema }),
  remove: (id: string) => http.delete(path(id), { schema: z.unknown() }),
  /** Answers with the table's bill, which this feature does not read. */
  requestBill: (id: string) => http.post(`${path(id)}/request-bill`, {}, { schema: z.unknown() }),
});

export type TablesApi = ReturnType<typeof createTablesApi>;
