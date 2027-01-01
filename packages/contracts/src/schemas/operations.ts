import { z } from 'zod';
import {
  APPROVAL_DECISIONS,
  APPROVAL_STATUS,
  DEVICE_TYPES,
  FULFILLMENT_MODES,
  JOB_SHEET_STATUS,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_DELIVERY_STATUS,
  NOTIFICATION_TEMPLATES,
  type ApprovalDecision,
  type ApprovalStatus,
  type AuthorizationMethod,
  type DeviceType,
  type FulfillmentMode,
  type JobSheetStatus,
  type NotificationChannel,
  type NotificationDeliveryStatus,
  type NotificationTemplateKey,
} from '../enums.js';
import { objectIdSchema } from './common.js';
import { parseIndianMobile } from '../phone.js';
import type {
  BillDto,
  JobExpenseDto,
  PaymentSummaryDto,
  PaymentTransactionDto,
  WarrantyDto,
} from './billing.js';

export const indianMobileSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    const parsed = parseIndianMobile(val);
    if (!parsed.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: parsed.message });
    }
  })
  .transform((val) => {
    const parsed = parseIndianMobile(val);
    return parsed.ok ? parsed.value : val;
  });

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name must be at least 2 characters').max(120),
  phone: indianMobileSchema,
  email: z.string().trim().email('Valid email address is required').max(160).toLowerCase(),
  emailConfirmedWithCustomer: z
    .boolean()
    .refine((val) => val === true, 'Confirm the email address with the customer first'),
});

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name must be at least 2 characters').max(120).optional(),
  phone: indianMobileSchema.optional(),
  email: z.string().trim().email('Valid email address is required').max(160).toLowerCase().optional(),
  emailConfirmedWithCustomer: z.boolean().optional(),
  reason: z.string().trim().max(300).optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

export const createDeviceSchema = z.object({
  customerId: objectIdSchema,
  deviceType: z.enum([
    DEVICE_TYPES.LAPTOP,
    DEVICE_TYPES.DESKTOP,
    DEVICE_TYPES.MACBOOK,
    DEVICE_TYPES.MOTHERBOARD,
    DEVICE_TYPES.STORAGE,
    DEVICE_TYPES.MONITOR,
    DEVICE_TYPES.PRINTER,
    DEVICE_TYPES.SCANNER,
    DEVICE_TYPES.NETWORKING,
    DEVICE_TYPES.CCTV,
    DEVICE_TYPES.MOBILE_PHONE,
    DEVICE_TYPES.OTHER,
  ]),
  brand: z.string().trim().min(1, 'Brand is required').max(80),
  model: z.string().trim().max(100).optional(),
  serialOrImei: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type CreateDeviceInput = z.infer<typeof createDeviceSchema>;

export const createJobSheetSchema = z.object({
  customerId: objectIdSchema,
  deviceId: objectIdSchema,
  fulfillmentMode: z
    .enum([
      FULFILLMENT_MODES.WALK_IN,
      FULFILLMENT_MODES.DOORSTEP,
      FULFILLMENT_MODES.PICKUP_DELIVERY,
    ])
    .optional(),
  reportedProblem: z.string().trim().min(3, 'Reported problem is required').max(2000),
  physicalCondition: z.string().trim().max(1000).optional(),
  receivedAccessories: z.string().trim().max(1000).optional(),
  staffNotes: z.string().trim().max(2000).optional(),
  receivedAt: z.string().datetime().optional(),
});

export type CreateJobSheetInput = z.infer<typeof createJobSheetSchema>;

export const estimateLineItemSchema = z.object({
  label: z.string().trim().min(1, 'Line item description is required').max(160),
  chargeType: z.enum(['SERVICE', 'SPARE_PART']),
  quantity: z.number().min(1).max(100),
  unitAmount: z.number().min(0).max(1000000),
});

export const updateEstimateSchema = z.object({
  diagnosis: z.string().trim().min(2, 'Diagnosis is required').max(3000),
  proposedRepair: z.string().trim().min(2, 'Proposed repair description is required').max(3000),
  internalNotes: z.string().trim().max(3000).optional(),
  lineItems: z.array(estimateLineItemSchema).min(1, 'Add at least one estimate line item').max(50),
});

export type EstimateLineItemInput = z.infer<typeof estimateLineItemSchema>;
export type UpdateEstimateInput = z.infer<typeof updateEstimateSchema>;

export const updateJobSheetLifecycleSchema = z.object({
  lifecycleStatus: z.enum([
    JOB_SHEET_STATUS.DIAGNOSIS,
    JOB_SHEET_STATUS.IN_REPAIR,
    JOB_SHEET_STATUS.TESTING,
    JOB_SHEET_STATUS.COMPLETED,
    JOB_SHEET_STATUS.READY_FOR_DELIVERY,
  ]),
  testingSummary: z.string().trim().max(1000).optional(),
});

export const returnDeviceSchema = z.object({
  reason: z.string().trim().min(2, 'Return note is required').max(500),
  closeImmediately: z.boolean().optional(),
});

export const confirmApprovalDecisionSchema = z.object({
  decision: z.enum([APPROVAL_DECISIONS.APPROVED, APPROVAL_DECISIONS.REJECTED]),
  approvalToken: z.string().trim().min(16, 'Approval token is required').max(200),
});

export type ConfirmApprovalDecisionInput = z.infer<typeof confirmApprovalDecisionSchema>;

export interface CustomerDto {
  _id: string;
  name: string;
  phone: string;
  email: string;
  contactRevision: number;
  emailConfirmedAt?: string;
  createdAt: string;
}

export interface DeviceDto {
  _id: string;
  customer: string | Pick<CustomerDto, '_id' | 'name' | 'phone' | 'email'>;
  deviceType: DeviceType;
  brand: string;
  model?: string;
  serialOrImei?: string;
  notes?: string;
  createdAt: string;
}

export interface EstimateVersionDto {
  version: number;
  diagnosis: string;
  proposedRepair: string;
  lineItems: Array<EstimateLineItemInput & { lineTotal: number }>;
  serviceTotal: number;
  partsTotal: number;
  totalEstimatedAmount: number;
  createdAt: string;
}

export interface ApprovalSnapshotDto {
  requestId?: string;
  status: ApprovalStatus;
  estimateVersion?: number;
  approvedAmount?: number;
  decision?: ApprovalDecision;
  authorizationMethod?: AuthorizationMethod;
  channel?: NotificationChannel;
  requestedAt?: string;
  decidedAt?: string;
  expiresAt?: string;
}

export interface NotificationLogDto {
  _id: string;
  templateKey: NotificationTemplateKey;
  channel: NotificationChannel;
  recipientMasked: string;
  status: NotificationDeliveryStatus;
  providerMessageId?: string;
  errorSummary?: string;
  sentAt: string;
}

export interface PublicJobSheetDto {
  jobNumber: string;
  customerName: string;
  device: Pick<DeviceDto, 'deviceType' | 'brand' | 'model' | 'serialOrImei'>;
  fulfillmentMode?: FulfillmentMode;
  reportedProblem: string;
  physicalCondition?: string;
  receivedAccessories?: string;
  receivedAt: string;
  lifecycleStatus: JobSheetStatus;
  currentEstimate: EstimateVersionDto | null;
  latestApproval: ApprovalSnapshotDto;
  testingSummary?: string;
  deliveredAt?: string;
  returnedWithoutRepairAt?: string;
  closedAt?: string;
  bill?: BillDto | null;
  paymentSummary?: PaymentSummaryDto;
  payments?: PaymentTransactionDto[];
  warranty?: WarrantyDto | null;
  parentJobNumber?: string;
}

export interface AdminJobSheetDto extends Omit<PublicJobSheetDto, 'customerName'> {
  _id: string;
  customer: CustomerDto;
  device: DeviceDto;
  staffNotes?: string;
  internalNotes?: string;
  currentEstimateVersion: number;
  estimates: EstimateVersionDto[];
  approvalHistory?: ApprovalSnapshotDto[];
  notifications?: NotificationLogDto[];
  expenses?: JobExpenseDto[];
  parentJobSheet?: string | { _id: string; jobNumber: string };
  customerAccessUrl?: string;
  accessIssuedAt?: string;
  accessExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}
