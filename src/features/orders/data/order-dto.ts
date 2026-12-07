import { z } from 'zod';

import {
  isNoteCode,
  ORDER_STATUSES,
  type KitchenSettings,
  type NewOrder,
  type Order,
} from '../domain';

const id = z.union([z.string(), z.number()]).transform(String);

/** Unknown note codes from a newer backend are dropped rather than failing the whole list. */
const NotesSchema = z.array(z.string()).transform((notes) => notes.filter(isNoteCode));

export const OrderItemDtoSchema = z.object({
  dishId: id,
  nameVi: z.string(),
  nameEn: z.string(),
  qty: z.number().int().positive(),
  notes: NotesSchema,
  price: z.number(),
});

export const OrderDtoSchema = z.object({
  id,
  number: z.string(),
  tableId: id,
  tableName: z.string(),
  status: z.enum(ORDER_STATUSES),
  waiterName: z.string(),
  createdAt: z.string(),
  items: z.array(OrderItemDtoSchema),
});
export type OrderDto = z.infer<typeof OrderDtoSchema>;

export const OrderListDtoSchema = z.object({ items: z.array(OrderDtoSchema) });

export const KitchenSettingsDtoSchema = z.object({
  lateThresholdMinutes: z.number().int().positive(),
});

export const toOrder = (dto: OrderDto): Order => ({
  id: dto.id,
  number: dto.number,
  tableId: dto.tableId,
  tableName: dto.tableName,
  status: dto.status,
  waiterName: dto.waiterName,
  createdAt: dto.createdAt,
  items: dto.items.map((it) => ({
    dishId: it.dishId,
    nameVi: it.nameVi,
    nameEn: it.nameEn,
    qty: it.qty,
    notes: it.notes,
    price: it.price,
  })),
});

export const toKitchenSettings = (
  dto: z.infer<typeof KitchenSettingsDtoSchema>,
): KitchenSettings => ({ lateThresholdMinutes: dto.lateThresholdMinutes });

/** `POST /orders` body. */
export const toCreateOrderDto = (order: NewOrder) => ({
  tableId: order.tableId,
  items: order.items.map((it) => ({ dishId: it.dishId, qty: it.qty, notes: [...it.notes] })),
});
