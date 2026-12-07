import { z } from 'zod';

import { computeTotals, PAYMENT_METHODS, type Bill, type Receipt } from '../domain';

const id = z.union([z.string(), z.number()]).transform(String);

const BillLineDtoSchema = z.object({
  dishId: id,
  nameVi: z.string(),
  nameEn: z.string(),
  qty: z.number().int().positive(),
  price: z.number().nonnegative(),
  notes: z.array(z.string()).default([]),
});

/** `GET /tables/:id/bill`. Totals are recomputed from the lines (same VND rounding rule). */
export const BillDtoSchema = z.object({
  tableId: id,
  tableName: z.string(),
  lines: z.array(BillLineDtoSchema),
  vatRate: z.number().min(0).max(1),
});
export type BillDto = z.infer<typeof BillDtoSchema>;

/** `POST /payments` (201) and `GET /payments/:id`. */
export const PaymentDtoSchema = z.object({
  id,
  invoiceNo: z.string(),
  tableId: id,
  tableName: z.string(),
  method: z.enum(PAYMENT_METHODS),
  total: z.number().nonnegative(),
  paidAt: z.string(),
});
export type PaymentDto = z.infer<typeof PaymentDtoSchema>;

export const toBill = (dto: BillDto): Bill => ({
  tableId: dto.tableId,
  tableName: dto.tableName,
  lines: dto.lines.map((l) => ({
    dishId: l.dishId,
    nameVi: l.nameVi,
    nameEn: l.nameEn,
    qty: l.qty,
    price: l.price,
    notes: l.notes,
  })),
  vatRate: dto.vatRate,
  ...computeTotals(dto.lines, dto.vatRate),
});

export const toReceipt = (dto: PaymentDto): Receipt => ({
  paymentId: dto.id,
  invoiceNo: dto.invoiceNo,
  tableId: dto.tableId,
  tableName: dto.tableName,
  method: dto.method,
  total: dto.total,
  paidAt: dto.paidAt,
});
