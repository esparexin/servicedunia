import { z } from 'zod';
import {
  BILL_STATUS,
  PAYMENT_METHODS,
  PAYMENT_RECORD_STATUS,
  PAYMENT_TYPES,
  type BillStatus,
  type PaymentMethod,
  type PaymentRecordStatus,
  type PaymentType,
} from '../enums.js';
import type { EstimateLineItemInput } from './operations.js';

export const addJobExpenseSchema = z.object({
  partDescription: z.string().trim().min(2, 'Part description is required').max(180),
  quantity: z.number().min(1).max(100),
  actualPurchaseCost: z.number().min(0).max(1000000),
  purchasedAt: z.string().datetime().optional(),
  purchaseReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(400).optional(),
});

export type AddJobExpenseInput = z.infer<typeof addJobExpenseSchema>;

export const finalizeBillSchema = z.object({
  discountAmount: z.number().min(0).max(1000000).optional(),
  notes: z.string().trim().max(500).optional(),
  noRepairPerformed: z.boolean().optional(),
});

export type FinalizeBillInput = z.infer<typeof finalizeBillSchema>;

export const recordPaymentSchema = z.object({
  method: z.enum([PAYMENT_METHODS.CASH, PAYMENT_METHODS.UPI]),
  paymentType: z.enum([PAYMENT_TYPES.ADVANCE, PAYMENT_TYPES.PARTIAL, PAYMENT_TYPES.FULL]),
  amount: z.number().positive('Payment amount must be greater than zero').max(1000000),
  referenceNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

export const reversePaymentSchema = z.object({
  reason: z.string().trim().min(3, 'Reversal reason is required').max(400),
});

export type ReversePaymentInput = z.infer<typeof reversePaymentSchema>;

export const refundCreditSchema = z.object({
  method: z.enum([PAYMENT_METHODS.CASH, PAYMENT_METHODS.UPI]),
  amount: z.number().positive('Refund amount must be greater than zero').max(1000000),
  referenceNumber: z.string().trim().max(120).optional(),
  reason: z.string().trim().min(3, 'Refund reason is required').max(400),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
});

export type RefundCreditInput = z.infer<typeof refundCreditSchema>;

export const saveWarrantySchema = z.object({
  applicable: z.boolean(),
  durationDays: z.number().int().min(0).max(3650).optional(),
  coveredScope: z.string().trim().max(500).optional(),
  terms: z.string().trim().max(1000).optional(),
  exclusions: z.string().trim().max(1000).optional(),
  startsAt: z.string().datetime().optional(),
});

export type SaveWarrantyInput = z.infer<typeof saveWarrantySchema>;

export const deliverJobSheetSchema = z.object({
  receivedByName: z.string().trim().min(2, 'Recipient name is required').max(120).optional(),
  deliveryNotes: z.string().trim().max(500).optional(),
  closeJobSheet: z.boolean().optional(),
});

export type DeliverJobSheetInput = z.infer<typeof deliverJobSheetSchema>;

export const createRepeatJobSheetSchema = z.object({
  reportedProblem: z.string().trim().min(3, 'Reported problem is required').max(2000),
  physicalCondition: z.string().trim().max(1000).optional(),
  receivedAccessories: z.string().trim().max(1000).optional(),
  staffNotes: z.string().trim().max(2000).optional(),
});

export type CreateRepeatJobSheetInput = z.infer<typeof createRepeatJobSheetSchema>;

export interface JobExpenseDto {
  _id: string;
  partDescription: string;
  quantity: number;
  actualPurchaseCost: number;
  purchasedAt?: string;
  purchaseReference?: string;
  notes?: string;
}

export interface BillLineItemDto extends EstimateLineItemInput {
  lineTotal: number;
}

export interface BillDto {
  billNumber: string;
  nonGstNotice: string;
  status: BillStatus;
  estimateVersion?: number;
  lineItems: BillLineItemDto[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  notes?: string;
  finalizedAt: string;
}

export interface PaymentSummaryDto {
  totalPaid: number;
  totalAdvance: number;
  totalRefunded: number;
  balanceDue: number;
  refundableCredit: number;
}

export interface PaymentTransactionDto {
  _id: string;
  receiptNumber: string;
  kind: PaymentType;
  method: PaymentMethod;
  amount: number;
  signedAmount: number;
  status: PaymentRecordStatus;
  referenceNumber?: string;
  notes?: string;
  reason?: string;
  reversedTransactionId?: string;
  recordedAt: string;
}

export interface WarrantyDto {
  applicable: boolean;
  durationDays?: number;
  startsAt?: string;
  expiresAt?: string;
  coveredScope?: string;
  terms?: string;
  exclusions?: string;
}

export { BILL_STATUS };
