import { z } from 'zod';

import { cursorPageSchema } from '@/core/network';

import type { KitchenSettings, NewOrder, NoteCode, Order, OrderStatus } from '../domain';

const API_ORDER_STATUSES = ['PENDING', 'COOKING', 'READY', 'SERVED', 'CANCELLED'] as const;
type ApiOrderStatus = (typeof API_ORDER_STATUSES)[number];

/**
 * Kitchen note presets: the API stores the preset key (`not_spicy`, shared with the web app),
 * the app its own code. Free-text notes typed on the web have no code and are not shown.
 */
const NOTE_KEYS: Readonly<Record<NoteCode, string>> = {
  notSpicy: 'not_spicy',
  lessIce: 'less_ice',
  noOnion: 'no_onion',
  extraVeg: 'extra_veggies',
  serveFirst: 'serve_first',
};
const NOTE_CODES_BY_KEY = new Map(
  Object.entries(NOTE_KEYS).map(([code, key]) => [key, code as NoteCode]),
);

const toNoteCodes = (notes: readonly string[]): NoteCode[] =>
  notes.flatMap((key) => {
    const code = NOTE_CODES_BY_KEY.get(key);
    return code ? [code] : [];
  });

export const OrderItemDtoSchema = z.object({
  dishId: z.string(),
  nameVi: z.string(),
  nameEn: z.string(),
  unitPrice: z.number().int().nonnegative(),
  qty: z.number().int().positive(),
  notes: z.array(z.string()),
});

/** `Order` of the API (only the fields the app reads). */
export const OrderDtoSchema = z.object({
  id: z.string(),
  /** Human code: `1042` (POS / QR) or `W1051` (website). */
  code: z.string(),
  status: z.enum(API_ORDER_STATUSES),
  tableId: z.string().nullable(),
  tableName: z.string().nullable(),
  waiterName: z.string().nullable(),
  customerName: z.string().nullable(),
  createdAt: z.string(),
  items: z.array(OrderItemDtoSchema),
});
export type OrderDto = z.infer<typeof OrderDtoSchema>;

/** `GET /orders`: `{ items, nextCursor }`. */
export const OrderPageDtoSchema = cursorPageSchema(OrderDtoSchema);

export const KitchenSettingsDtoSchema = z.object({
  lateThresholdMinutes: z.number().int().positive(),
});

export const toApiStatus = (status: OrderStatus): ApiOrderStatus =>
  status.toUpperCase() as ApiOrderStatus;

/** Cancelled orders are not part of the app's flow: callers drop them (`isListedOrder`). */
export const isListedOrder = (dto: OrderDto): boolean => dto.status !== 'CANCELLED';

export const toOrder = (dto: OrderDto): Order => ({
  id: dto.id,
  number: `#${dto.code}`,
  // Website orders (delivery / pickup) have no table: the kitchen sees the customer's name.
  tableId: dto.tableId ?? '',
  tableName: dto.tableName ?? dto.customerName ?? '',
  status: dto.status.toLowerCase() as OrderStatus,
  waiterName: dto.waiterName ?? '',
  createdAt: dto.createdAt,
  items: dto.items.map((it) => ({
    dishId: it.dishId,
    nameVi: it.nameVi,
    nameEn: it.nameEn,
    qty: it.qty,
    notes: toNoteCodes(it.notes),
    price: it.unitPrice,
  })),
});

export const toKitchenSettings = (
  dto: z.infer<typeof KitchenSettingsDtoSchema>,
): KitchenSettings => ({ lateThresholdMinutes: dto.lateThresholdMinutes });

/** `POST /orders` body (`CreatePosOrderRequest`). */
export const toCreateOrderDto = (order: NewOrder) => ({
  tableId: order.tableId,
  lines: order.items.map((it) => ({
    dishId: it.dishId,
    qty: it.qty,
    notes: it.notes.map((code) => NOTE_KEYS[code]),
  })),
});
