import { appError, err, type AppError, type Result } from '@/core/types';

import { canPay, type Bill, type PaymentMethod, type Receipt } from './bill';

import type { BillingRepository } from './billing-repository';

export interface BillingUseCases {
  getBill(tableId: string): Promise<Result<Bill, AppError>>;
  requestBill(tableId: string): Promise<Result<void, AppError>>;
  /** Collects payment for the whole bill. Refuses an empty bill without calling the backend. */
  pay(bill: Bill, method: PaymentMethod): Promise<Result<Receipt, AppError>>;
  getReceipt(paymentId: string): Promise<Result<Receipt, AppError>>;
  printReceipt(paymentId: string): Promise<Result<void, AppError>>;
  sendReceipt(paymentId: string): Promise<Result<void, AppError>>;
}

export const createBillingUseCases = (repository: BillingRepository): BillingUseCases => ({
  getBill: (tableId) => repository.getBill(tableId),
  requestBill: (tableId) => repository.requestBill(tableId),
  pay: async (bill, method) =>
    canPay(bill)
      ? repository.pay(bill.tableId, method)
      : err(appError('conflict', 'Nothing to pay', { code: 'EMPTY_BILL' })),
  getReceipt: (paymentId) => repository.getReceipt(paymentId),
  printReceipt: (paymentId) => repository.printReceipt(paymentId),
  sendReceipt: (paymentId) => repository.sendReceipt(paymentId),
});
