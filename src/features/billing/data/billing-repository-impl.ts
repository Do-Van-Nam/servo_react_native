import { mapResult } from '@/core/types';

import { toBill, toReceipt } from './billing-dto';

import type { BillingRepository } from '../domain';
import type { BillingApi } from './billing-api';

const toVoid = () => undefined;

export const createBillingRepository = (api: BillingApi): BillingRepository => ({
  getBill: async (tableId) => mapResult(await api.getBill(tableId), toBill),
  requestBill: async (tableId) => mapResult(await api.requestBill(tableId), toVoid),
  pay: async (tableId, method) => mapResult(await api.pay(tableId, method), toReceipt),
  getReceipt: async (paymentId) => mapResult(await api.getPayment(paymentId), toReceipt),
  printReceipt: async (paymentId) => mapResult(await api.print(paymentId), toVoid),
  sendReceipt: async (paymentId) => mapResult(await api.send(paymentId), toVoid),
});
