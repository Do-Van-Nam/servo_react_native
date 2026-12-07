import { z } from 'zod';

import type { HttpClient } from '@/core/network';

import { BillDtoSchema, PaymentDtoSchema } from './billing-dto';

import type { PaymentMethod } from '../domain';

const Ignored = z.unknown();

/** Remote data source: raw endpoints, DTOs in and out. */
export const createBillingApi = (http: HttpClient) => ({
  getBill: (tableId: string) =>
    http.get(`/tables/${encodeURIComponent(tableId)}/bill`, { schema: BillDtoSchema }),
  requestBill: (tableId: string) =>
    http.post(`/tables/${encodeURIComponent(tableId)}/request-bill`, {}, { schema: Ignored }),
  pay: (tableId: string, method: PaymentMethod) =>
    http.post('/payments', { tableId, method }, { schema: PaymentDtoSchema }),
  getPayment: (paymentId: string) =>
    http.get(`/payments/${encodeURIComponent(paymentId)}`, { schema: PaymentDtoSchema }),
  print: (paymentId: string) =>
    http.post(`/payments/${encodeURIComponent(paymentId)}/print`, {}, { schema: Ignored }),
  send: (paymentId: string) =>
    http.post(`/payments/${encodeURIComponent(paymentId)}/send`, {}, { schema: Ignored }),
});

export type BillingApi = ReturnType<typeof createBillingApi>;
