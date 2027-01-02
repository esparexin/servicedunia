import { z } from 'zod';
import {
  APPROVAL_DECISIONS,
  APPROVAL_STATUS,
  AUTHORIZATION_METHODS,
  BILL_STATUS,
  DEVICE_TYPES,
  FULFILLMENT_MODES,
  JOB_SHEET_STATUS,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_DELIVERY_STATUS,
  NOTIFICATION_TEMPLATES,
  PAYMENT_METHODS,
  PAYMENT_RECORD_STATUS,
  PAYMENT_TYPES,
  type ApprovalDecision,
  type ApprovalStatus,
  type AuthorizationMethod,
  type BillStatus,
  type DeviceType,
  type FulfillmentMode,
  type JobSheetStatus,
  type NotificationChannel,
  type NotificationDeliveryStatus,
  type NotificationTemplateKey,
  type PaymentMethod,
  type PaymentRecordStatus,
  type PaymentType,
} from '../enums.js';
import { estimateLineItemSchema } from './operations.js';

const enumValues = <T extends string>(obj: Record<string, T>) => Object.values(obj) as [T, ...T[]];

const DEVICE_TYPE_ENUM = z.enum(enumValues<DeviceType>(DEVICE_TYPES));
const FULFILLMENT_ENUM = z.enum(enumValues<FulfillmentMode>(FULFILLMENT_MODES));
const JOB_STATUS_ENUM = z.enum(enumValues<JobSheetStatus>(JOB_SHEET_STATUS));
const APPROVAL_STATUS_ENUM = z.enum(enumValues<ApprovalStatus>(APPROVAL_STATUS));
const APPROVAL_DECISION_ENUM = z.enum(enumValues<ApprovalDecision>(APPROVAL_DECISIONS));
const AUTH_METHOD_ENUM = z.enum(enumValues<AuthorizationMethod>(AUTHORIZATION_METHODS));
const CHANNEL_ENUM = z.enum(enumValues<NotificationChannel>(NOTIFICATION_CHANNELS));
const DELIVERY_STATUS_ENUM = z.enum(enumValues<NotificationDeliveryStatus>(NOTIFICATION_DELIVERY_STATUS));
const TEMPLATE_KEY_ENUM = z.enum(enumValues<NotificationTemplateKey>(NOTIFICATION_TEMPLATES));
const PAYMENT_METHOD_ENUM = z.enum(enumValues<PaymentMethod>(PAYMENT_METHODS));
const PAYMENT_TYPE_ENUM = z.enum(enumValues<PaymentType>(PAYMENT_TYPES));
const PAYMENT_STATUS_ENUM = z.enum(enumValues<PaymentRecordStatus>(PAYMENT_RECORD_STATUS));
const BILL_STATUS_ENUM = z.enum(enumValues<BillStatus>(BILL_STATUS));

export const customerDtoSchema = z.object({
  _id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  contactRevision: z.number().int().min(1).default(1),
  emailConfirmedAt: z.string().optional(),
  createdAt: z.string(),
});

export const deviceDtoSchema = z.object({
  _id: z.string(),
  customer: z.union([
    z.string(),
    z.object({ _id: z.string(), name: z.string(), phone: z.string(), email: z.string() }),
  ]),
  deviceType: DEVICE_TYPE_ENUM,
  brand: z.string(),
  model: z.string().optional(),
  serialOrImei: z.string().optional(),
  notes: z.string().optional(),
  createdAt: z.string(),
});

export const estimateVersionDtoSchema = z.object({
  version: z.number().int().min(1),
  diagnosis: z.string(),
  proposedRepair: z.string(),
  lineItems: z.array(estimateLineItemSchema.extend({ lineTotal: z.number().min(0) })),
  serviceTotal: z.number().min(0),
  partsTotal: z.number().min(0),
  totalEstimatedAmount: z.number().min(0),
  createdAt: z.string(),
});

export const approvalSnapshotDtoSchema = z.object({
  requestId: z.string().optional(),
  status: APPROVAL_STATUS_ENUM,
  estimateVersion: z.number().int().optional(),
  approvedAmount: z.number().optional(),
  decision: APPROVAL_DECISION_ENUM.optional(),
  authorizationMethod: AUTH_METHOD_ENUM.optional(),
  channel: CHANNEL_ENUM.optional(),
  requestedAt: z.string().optional(),
  decidedAt: z.string().optional(),
  expiresAt: z.string().optional(),
});

export const notificationLogDtoSchema = z.object({
  _id: z.string(),
  templateKey: TEMPLATE_KEY_ENUM,
  channel: CHANNEL_ENUM,
  recipientMasked: z.string(),
  status: DELIVERY_STATUS_ENUM,
  providerMessageId: z.string().optional(),
  errorSummary: z.string().optional(),
  sentAt: z.string(),
});

export const jobExpenseDtoSchema = z.object({
  _id: z.string(),
  partDescription: z.string(),
  quantity: z.number().min(1),
  actualPurchaseCost: z.number().min(0),
  purchasedAt: z.string().optional(),
  purchaseReference: z.string().optional(),
  notes: z.string().optional(),
});

export const billDtoSchema = z.object({
  billNumber: z.string(),
  nonGstNotice: z.string(),
  status: BILL_STATUS_ENUM,
  estimateVersion: z.number().int().optional(),
  lineItems: z.array(estimateLineItemSchema.extend({ lineTotal: z.number().min(0) })),
  subtotal: z.number().min(0),
  discountAmount: z.number().min(0),
  totalAmount: z.number().min(0),
  notes: z.string().optional(),
  finalizedAt: z.string(),
});

export const paymentSummaryDtoSchema = z.object({
  totalPaid: z.number().min(0),
  totalAdvance: z.number().min(0),
  totalRefunded: z.number().min(0),
  balanceDue: z.number().min(0),
  refundableCredit: z.number().min(0),
});

export const paymentTransactionDtoSchema = z.object({
  _id: z.string(),
  receiptNumber: z.string(),
  kind: PAYMENT_TYPE_ENUM,
  method: PAYMENT_METHOD_ENUM,
  amount: z.number().min(0),
  signedAmount: z.number(),
  status: PAYMENT_STATUS_ENUM,
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
  reason: z.string().optional(),
  reversedTransactionId: z.string().optional(),
  recordedAt: z.string(),
});

export const warrantyDtoSchema = z.object({
  applicable: z.boolean(),
  durationDays: z.number().int().min(0).optional(),
  startsAt: z.string().optional(),
  expiresAt: z.string().optional(),
  coveredScope: z.string().optional(),
  terms: z.string().optional(),
  exclusions: z.string().optional(),
});

export const publicJobSheetDtoSchema = z.object({
  jobNumber: z.string(),
  customerName: z.string(),
  device: z.object({
    deviceType: DEVICE_TYPE_ENUM,
    brand: z.string(),
    model: z.string().optional(),
    serialOrImei: z.string().optional(),
  }),
  fulfillmentMode: FULFILLMENT_ENUM.optional(),
  reportedProblem: z.string(),
  physicalCondition: z.string().optional(),
  receivedAccessories: z.string().optional(),
  receivedAt: z.string(),
  lifecycleStatus: JOB_STATUS_ENUM,
  currentEstimate: estimateVersionDtoSchema.nullable(),
  latestApproval: approvalSnapshotDtoSchema,
  testingSummary: z.string().optional(),
  deliveredAt: z.string().optional(),
  returnedWithoutRepairAt: z.string().optional(),
  closedAt: z.string().optional(),
  bill: billDtoSchema.nullable().optional(),
  paymentSummary: paymentSummaryDtoSchema.optional(),
  payments: z.array(paymentTransactionDtoSchema).optional(),
  warranty: warrantyDtoSchema.nullable().optional(),
  parentJobNumber: z.string().optional(),
});

export const adminJobSheetDtoSchema = publicJobSheetDtoSchema
  .omit({ customerName: true })
  .extend({
    _id: z.string(),
    customer: customerDtoSchema,
    device: deviceDtoSchema,
    staffNotes: z.string().optional(),
    internalNotes: z.string().optional(),
    currentEstimateVersion: z.number().int().min(0),
    estimates: z.array(estimateVersionDtoSchema),
    approvalHistory: z.array(approvalSnapshotDtoSchema).optional(),
    notifications: z.array(notificationLogDtoSchema).optional(),
    expenses: z.array(jobExpenseDtoSchema).optional(),
    parentJobSheet: z.union([z.string(), z.object({ _id: z.string(), jobNumber: z.string() })]).optional(),
    customerAccessUrl: z.string().optional(),
    accessIssuedAt: z.string().optional(),
    accessExpiresAt: z.string().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
    latestTransaction: paymentTransactionDtoSchema.optional(),
  });
