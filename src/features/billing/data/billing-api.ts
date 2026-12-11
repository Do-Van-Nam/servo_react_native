import { z } from 'zod';

import type { HttpClient } from '@/core/network';

import { BillDtoSchema, PaymentDtoSchema, toApiPaymentMethod } from './billing-dto';

import type { PaymentMethod } from '../domain';

const Ignored = z.unknown();
const tablePath = (tableId: string) => `/tables/${encodeURIComponent(tableId)}`;
const paymentPath = (paymentId: string) => `/payments/${encodeURIComponent(paymentId)}`;

/** Remote data source: raw endpoints, DTOs in and out. */
export const createBillingApi = (http: HttpClient) => ({
  getBill: (tableId: string) => http.get(`${tablePath(tableId)}/bill`, { schema: BillDtoSchema }),
  requestBill: (tableId: string) =>
    http.post(`${tablePath(tableId)}/request-bill`, {}, { schema: Ignored }),
  pay: (tableId: string, method: PaymentMethod) =>
    http.post(
      '/payments',
      { tableId, method: toApiPaymentMethod(method) },
      { schema: PaymentDtoSchema },
    ),
  getPayment: (paymentId: string) => http.get(paymentPath(paymentId), { schema: PaymentDtoSchema }),
  send: (paymentId: string, email: string) =>
    http.post(`${paymentPath(paymentId)}/send`, { email }, { schema: Ignored }),
});

export type BillingApi = ReturnType<typeof createBillingApi>;
