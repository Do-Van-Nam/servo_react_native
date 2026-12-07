import { z } from 'zod';

import { TABLE_STATUSES, ZONES, type Table, type TableInput } from '../domain';

export const TableDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  seats: z.number().int(),
  zone: z.enum(ZONES),
  status: z.enum(TABLE_STATUSES),
  openOrders: z.number().int().nonnegative().default(0),
});
export type TableDto = z.infer<typeof TableDtoSchema>;

export const TableListDtoSchema = z.object({ items: z.array(TableDtoSchema) });

/** Body of POST /tables and PATCH /tables/:id. */
export interface TableInputDto {
  name: string;
  seats: number;
  zone: TableInput['zone'];
}

export const toTable = (dto: TableDto): Table => ({
  id: dto.id,
  name: dto.name,
  seats: dto.seats,
  zone: dto.zone,
  status: dto.status,
  openOrders: dto.openOrders,
});

export const toTableInputDto = (input: TableInput): TableInputDto => ({
  name: input.name,
  seats: input.seats,
  zone: input.zone,
});
