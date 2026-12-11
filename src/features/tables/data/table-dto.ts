import { z } from 'zod';

import type { Table, TableInput, TableStatus, Zone } from '../domain';

const API_ZONES = ['INDOOR', 'OUTDOOR', 'VIP'] as const;
const API_TABLE_STATUSES = ['FREE', 'SERVING', 'BILLING'] as const;

/** `Table` of the API. */
export const TableDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  seats: z.number().int(),
  zone: z.enum(API_ZONES),
  status: z.enum(API_TABLE_STATUSES),
  qrToken: z.string(),
  openOrders: z.number().int().nonnegative(),
});
export type TableDto = z.infer<typeof TableDtoSchema>;

export const TableListDtoSchema = z.object({ items: z.array(TableDtoSchema) });

/** Body of POST /tables and PATCH /tables/:id. */
export interface TableInputDto {
  name: string;
  seats: number;
  zone: (typeof API_ZONES)[number];
}

export const toTable = (dto: TableDto): Table => ({
  id: dto.id,
  name: dto.name,
  seats: dto.seats,
  zone: dto.zone.toLowerCase() as Zone,
  status: dto.status.toLowerCase() as TableStatus,
  openOrders: dto.openOrders,
});

export const toTableInputDto = (input: TableInput): TableInputDto => ({
  name: input.name,
  seats: input.seats,
  zone: input.zone.toUpperCase() as TableInputDto['zone'],
});
