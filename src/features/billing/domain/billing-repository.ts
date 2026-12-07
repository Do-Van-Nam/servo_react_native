import type { AppError, Result } from '@/core/types';

import type { Bill, PaymentMethod, Receipt } from './bill';

export interface BillingRepository {
  getBill(tableId: string): Promise<Result<Bill, AppError>>;
  /** Marks the table as awaiting payment (G4). */
  requestBill(tableId: string): Promise<Result<void, AppError>>;
  pay(tableId: string, method: PaymentMethod): Promise<Result<Receipt, AppError>>;
  getReceipt(paymentId: string): Promise<Result<Receipt, AppError>>;
  printReceipt(paymentId: string): Promise<Result<void, AppError>>;
  sendReceipt(paymentId: string): Promise<Result<void, AppError>>;
}
