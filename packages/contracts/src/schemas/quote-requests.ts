import { z } from 'zod';
import {
  QUOTE_DELIVERY_STATUS,
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  QUOTE_STATUS,
  type QuoteDeliveryStatus,
  type QuoteItemPricingStatus,
  type QuoteItemType,
  type QuoteStatus,
} from '../quote-enums.js';
import { pricingDiscountTypeSchema } from '../quote-pricing.js';
import { objectIdSchema } from './common.js';
import { quoteCustomerAddressSchema } from './quote-address.js';

const QUOTE_STATUS_VALUES = Object.values(QUOTE_STATUS) as [QuoteStatus, ...QuoteStatus[]];
const QUOTE_DELIVERY_VALUES = Object.values(QUOTE_DELIVERY_STATUS) as [
  QuoteDeliveryStatus,
  ...QuoteDeliveryStatus[],
];
const QUOTE_ITEM_TYPE_VALUES = Object.values(QUOTE_ITEM_TYPE) as [
  QuoteItemType,
  ...QuoteItemType[],
];
const QUOTE_PRICING_STATUS_VALUES = Object.values(QUOTE_ITEM_PRICING_STATUS) as [
  QuoteItemPricingStatus,
  ...QuoteItemPricingStatus[],
];

export const quotationStatusSchema = z.enum(QUOTE_STATUS_VALUES);
export const quotationDeliveryStatusSchema = z.enum(QUOTE_DELIVERY_VALUES);
export const quotationLineItemTypeSchema = z.enum(QUOTE_ITEM_TYPE_VALUES);
export const quotationItemPricingStatusSchema = z.enum(QUOTE_PRICING_STATUS_VALUES);

export const quotationCompanySnapshotSchema = z
  .object({
    companyName: z.string().trim().min(1).max(150),
    tradingName: z.string().trim().max(150).nullable().optional(),
    registeredAddress: z.string().trim().max(500).nullable().optional(),
    contactEmail: z.string().trim().email().nullable().optional(),
    contactPhone: z.string().trim().max(30).nullable().optional(),
    websiteUrl: z.string().trim().max(255).nullable().optional(),
    gstin: z.string().trim().max(30).nullable().optional(),
    logoUrl: z.string().trim().max(500).nullable().optional(),
    quotationTerms: z.string().trim().max(2000).nullable().optional(),
    bankDetails: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export const catalogueEnquiryItemSchema = z
  .object({
    itemType: z.literal('catalogue').optional(),
    productId: objectIdSchema,
    variantId: objectIdSchema.nullable().optional(),
    quantity: z.number().int().positive().default(1),
  })
  .strict();

export const unlistedEnquiryItemSchema = z
  .object({
    itemType: z.literal('unlisted'),
    productName: z.string().trim().min(1).max(200),
    variantModel: z.string().trim().max(100).nullable().optional(),
    unit: z.string().trim().min(1).max(50).default('piece'),
    requestedSpecs: z.string().trim().max(500).nullable().optional(),
    quantity: z.number().int().positive().default(1),
  })
  .strict();

export const customerEnquiryItemSchema = z.union([
  catalogueEnquiryItemSchema,
  unlistedEnquiryItemSchema,
]);

export const customerEnquiryCreateSchema = z
  .object({
    customerName: z.string().trim().min(1).max(100),
    customerEmail: z.string().trim().email().nullable().optional(),
    customerPhone: z.string().trim().min(10).max(20).nullable().optional(),
    customerAddress: quoteCustomerAddressSchema.nullable().optional(),
    customerNotes: z.string().trim().max(1000).nullable().optional(),
    items: z.array(customerEnquiryItemSchema).min(1).max(100),
    idempotencyKey: z.string().trim().max(128).nullable().optional(),
  })
  .strict();

export const customerEnquiryResponseSchema = z
  .object({
    id: objectIdSchema.optional(),
    referenceNumber: z.string(),
    status: z.enum([QUOTE_STATUS.SUBMITTED, QUOTE_STATUS.ISSUED]),
    deliveryStatus: quotationDeliveryStatusSchema.default(QUOTE_DELIVERY_STATUS.NOT_APPLICABLE),
    expectedResponseText: z.string().nullable().optional(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const quotationBaseLineItemShape = {
  id: z.string(),
  productId: objectIdSchema.nullable(),
  itemType: quotationLineItemTypeSchema.default(QUOTE_ITEM_TYPE.CATALOGUE),
  pricingStatus: quotationItemPricingStatusSchema.default(QUOTE_ITEM_PRICING_STATUS.QUOTED),
  productName: z.string(),
  productSlug: z.string(),
  variantId: objectIdSchema.nullable(),
  variantModel: z.string().nullable(),
  requestedSpecs: z.string().nullable().optional(),
  sku: z.string().nullable(),
  unit: z.string(),
  quantity: z.number().int().positive(),
};

export const quotationLineItemDtoSchema = z
  .object({
    ...quotationBaseLineItemShape,
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: pricingDiscountTypeSchema,
    discountValue: z.number().int().nonnegative(),
    discountAmountPaise: z.number().int().nonnegative(),
    finalUnitPricePaise: z.number().int().nonnegative(),
    lineTotalPaise: z.number().int().nonnegative(),
  })
  .strict();

export const quotationRevisionDtoSchema = z
  .object({
    id: z.string(),
    revisionNumber: z.number().int().positive(),
    subtotalPaise: z.number().int().nonnegative(),
    discountTotalPaise: z.number().int().nonnegative(),
    grandTotalPaise: z.number().int().nonnegative(),
    itemsSnapshot: z.array(quotationLineItemDtoSchema),
    customerAddressSnapshot: quoteCustomerAddressSchema.nullable().optional(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const adminQuotationDetailSchema = z
  .object({
    id: objectIdSchema,
    referenceNumber: z.string(),
    customerName: z.string(),
    customerEmail: z.string().nullable(),
    customerPhone: z.string().nullable(),
    customerAddress: quoteCustomerAddressSchema.nullable().optional(),
    customerNotes: z.string().nullable(),
    status: quotationStatusSchema,
    revisionNumber: z.number().int().nonnegative().default(0),
    expectedResponseText: z.string().nullable().optional(),
    deliveryStatus: quotationDeliveryStatusSchema.default(QUOTE_DELIVERY_STATUS.NOT_APPLICABLE),
    subtotalPaise: z.number().int().nonnegative(),
    discountTotalPaise: z.number().int().nonnegative(),
    grandTotalPaise: z.number().int().nonnegative(),
    items: z.array(quotationLineItemDtoSchema),
    revisions: z.array(quotationRevisionDtoSchema).optional(),
    companySnapshot: quotationCompanySnapshotSchema.nullable().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const adminQuotationListQuerySchema = z
  .object({
    status: quotationStatusSchema.optional(),
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export const adminQuotationListResponseSchema = z
  .object({
    items: z.array(adminQuotationDetailSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const adminQuotationStatusUpdateSchema = z
  .object({
    status: quotationStatusSchema,
  })
  .strict();

export const adminQuotationItemResolveInputSchema = z
  .object({
    itemId: z.string().min(1),
    action: z.enum(['quote', 'not_available']),
    mrpPaise: z.number().int().nonnegative().optional(),
    offerPricePaise: z.number().int().nonnegative().optional(),
    discountType: pricingDiscountTypeSchema.optional(),
    discountValue: z.number().int().nonnegative().optional(),
  })
  .strict();

export const adminQuotationItemsResolveSchema = z
  .object({
    items: z.array(adminQuotationItemResolveInputSchema).min(1).max(100),
    expectedResponseText: z.string().trim().max(120).nullable().optional(),
  })
  .strict();

export const quotationMetricsResponseSchema = z
  .object({
    totalRequestsReceived: z.number().int().nonnegative(),
    totalQuotationsGenerated: z.number().int().nonnegative(),
    totalQuotationValuePaise: z.number().int().nonnegative(),
    frequentlyRequestedProducts: z.array(
      z
        .object({
          productId: objectIdSchema,
          productName: z.string(),
          distinctRequestCount: z.number().int().nonnegative(),
          totalRequestedQuantity: z.number().int().nonnegative(),
        })
        .strict(),
    ),
  })
  .strict();

const QUOTATION_TRANSITIONS: Record<QuoteStatus, readonly QuoteStatus[]> = {
  submitted: ['draft', 'issued', 'rejected'],
  draft: ['issued', 'rejected'],
  issued: ['delivered'],
  delivered: [],
  rejected: [],
};

export function canTransitionQuotation(from: QuoteStatus, to: QuoteStatus): boolean {
  return from === to || QUOTATION_TRANSITIONS[from].includes(to);
}

export type CustomerEnquiryItem = z.infer<typeof customerEnquiryItemSchema>;
export type CustomerEnquiryCreate = z.infer<typeof customerEnquiryCreateSchema>;
export type CustomerEnquiryResponse = z.infer<typeof customerEnquiryResponseSchema>;
export type QuotationLineItemDto = z.infer<typeof quotationLineItemDtoSchema>;
export type QuotationRevisionDto = z.infer<typeof quotationRevisionDtoSchema>;
export type AdminQuotationDetail = z.infer<typeof adminQuotationDetailSchema>;
export type AdminQuotationListQuery = z.infer<typeof adminQuotationListQuerySchema>;
export type AdminQuotationListResponse = z.infer<typeof adminQuotationListResponseSchema>;
export type AdminQuotationItemsResolve = z.infer<typeof adminQuotationItemsResolveSchema>;
export type QuotationMetricsResponse = z.infer<typeof quotationMetricsResponseSchema>;
