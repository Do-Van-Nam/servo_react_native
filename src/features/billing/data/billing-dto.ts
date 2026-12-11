import { z } from 'zod';

import type { Bill, PaymentMethod, Receipt } from '../domain';

const API_PAYMENT_METHODS = ['CASH', 'BANK_QR', 'CARD', 'EWALLET'] as const;
type ApiPaymentMethod = (typeof API_PAYMENT_METHODS)[number];

const METHOD_TO_API: Readonly<Record<PaymentMethod, ApiPaymentMethod>> = {
  cash: 'CASH',
  transfer: 'BANK_QR',
  card: 'CARD',
  ewallet: 'EWALLET',
};
const METHOD_FROM_API: Readonly<Record<ApiPaymentMethod, PaymentMethod>> = {
  CASH: 'cash',
  BANK_QR: 'transfer',
  CARD: 'card',
  EWALLET: 'ewallet',
};

export const toApiPaymentMethod = (method: PaymentMethod): ApiPaymentMethod =>
  METHOD_TO_API[method];

const money = z.number().int().nonnegative();

/** `BillLine` of the API: one dish merged across the table's unpaid orders. */
const BillLineDtoSchema = z.object({
  dishId: z.string(),
  nameVi: z.string(),
  nameEn: z.string(),
  qty: z.number().int().positive(),
  unitPrice: money,
  total: money,
});

/** `GET /tables/:id/bill`. */
export const BillDtoSchema = z.object({
  tableId: z.string(),
  tableName: z.string(),
  lines: z.array(BillLineDtoSchema),
  subtotal: money,
  vatRate: z.number().min(0).max(1),
  vat: money,
  total: money,
});
export type BillDto = z.infer<typeof BillDtoSchema>;

/** `POST /payments` (201) and `GET /payments/:id` (only the fields the receipt shows). */
export const PaymentDtoSchema = z.object({
  id: z.string(),
  /** Receipt number, e.g. `HD7412`. */
  code: z.string(),
  tableId: z.string().nullable(),
  tableName: z.string().nullable(),
  method: z.enum(API_PAYMENT_METHODS),
  total: money,
  createdAt: z.string(),
});
export type PaymentDto = z.infer<typeof PaymentDtoSchema>;

/** The bill lines carry no kitchen notes: they are per order item, not per billed dish. */
export const toBill = (dto: BillDto): Bill => ({
  tableId: dto.tableId,
  tableName: dto.tableName,
  lines: dto.lines.map((l) => ({
    dishId: l.dishId,
    nameVi: l.nameVi,
    nameEn: l.nameEn,
    qty: l.qty,
    price: l.unitPrice,
    notes: [],
  })),
  vatRate: dto.vatRate,
  // The API's totals are the ones it charges: show those, not a client-side recomputation.
  subtotal: dto.subtotal,
  vat: dto.vat,
  total: dto.total,
});

export const toReceipt = (dto: PaymentDto): Receipt => ({
  paymentId: dto.id,
  invoiceNo: dto.code,
  tableId: dto.tableId ?? '',
  tableName: dto.tableName ?? '',
  method: METHOD_FROM_API[dto.method],
  total: dto.total,
  paidAt: dto.createdAt,
});
