import {
  API_ENDPOINTS,
  type AddJobExpenseInput,
  type AdminJobSheetDto,
  type ApiSuccess,
  type CreateRepeatJobSheetInput,
  type DeliverJobSheetInput,
  type FinalizeBillInput,
  type RecordPaymentInput,
  type RefundCreditInput,
  type ReversePaymentInput,
  type SaveWarrantyInput,
} from '@servicedunia/contracts';
import { authHeader, opFetch } from './operations-api';

export const adminAddJobExpense = (token: string, id: string, body: AddJobExpenseInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_EXPENSES(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminRemoveJobExpense = (token: string, id: string, expenseId: string) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_EXPENSE_BY_ID(id, expenseId), {
    method: 'DELETE',
    headers: authHeader(token),
  });

export const adminFinalizeBill = (token: string, id: string, body: FinalizeBillInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_BILL(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminRecordPayment = (token: string, id: string, body: RecordPaymentInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_PAYMENTS(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminReversePayment = (token: string, id: string, paymentId: string, body: ReversePaymentInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_PAYMENT_REVERSE(id, paymentId), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminRefundCredit = (token: string, id: string, body: RefundCreditInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_CREDIT_REFUND(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminSaveWarranty = (token: string, id: string, body: SaveWarrantyInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_WARRANTY(id), {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminDeliverJobSheet = (token: string, id: string, body: DeliverJobSheetInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_DELIVER(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminCreateRepeatJobSheet = (token: string, id: string, body: CreateRepeatJobSheetInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_REPEAT(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });
