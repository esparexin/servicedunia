import { z } from 'zod';
import { CONTENT_STATUS } from '../enums.js';
import {
  QUOTE_IMPORT_BATCH_STATUSES,
  QUOTE_IMPORT_MODES,
  QUOTE_IMPORT_ROW_STATUSES,
  QUOTE_PRODUCT_IMAGE_LIMITS,
} from '../quote-enums.js';
import { objectIdSchema } from './common.js';
import { quoteCustomerAddressSchema } from './quote-address.js';
import {
  optionalBarcodeSchema,
  optionalGtinSchema,
  optionalMpnSchema,
  quoteProductRoleSchema,
  quoteProductStatusSchema,
} from './quote-catalogue.js';
import {
  adminQuotationDetailSchema,
  quotationItemPricingStatusSchema,
  quotationLineItemTypeSchema,
  quotationStatusSchema,
} from './quote-requests.js';

export const guestProfileDtoSchema = z
  .object({
    id: objectIdSchema,
    customerName: z.string().nullable(),
    customerEmail: z.string().nullable(),
    customerPhone: z.string().nullable(),
    customerAddress: quoteCustomerAddressSchema.nullable().optional(),
    expiresAt: z.string().datetime(),
  })
  .strict();

export const guestProfileUpdateSchema = z
  .object({
    customerName: z.string().trim().min(1).max(100).nullable().optional(),
    customerEmail: z.string().trim().email().toLowerCase().nullable().optional(),
    customerPhone: z.string().trim().min(10).max(20).nullable().optional(),
    customerAddress: quoteCustomerAddressSchema.nullable().optional(),
  })
  .strict();

export const guestQuotationLineItemSchema = z
  .object({
    id: z.string(),
    productId: objectIdSchema.nullable(),
    itemType: quotationLineItemTypeSchema.default('catalogue'),
    pricingStatus: quotationItemPricingStatusSchema.default('quoted'),
    productName: z.string(),
    productSlug: z.string(),
    variantId: objectIdSchema.nullable(),
    variantModel: z.string().nullable(),
    requestedSpecs: z.string().nullable().optional(),
    sku: z.string().nullable(),
    unit: z.string(),
    quantity: z.number().int().positive(),
  })
  .strict();

export const guestQuotationDetailSchema = z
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
    requestedItems: z.array(guestQuotationLineItemSchema),
    issuedDocument: adminQuotationDetailSchema.nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const guestQuotationListResponseSchema = z
  .object({
    profile: guestProfileDtoSchema.nullable(),
    quotations: z.array(guestQuotationDetailSchema),
  })
  .strict();

export const guestQuotationEmailUpdateSchema = z
  .object({
    customerEmail: z.string().trim().email().toLowerCase().nullable(),
  })
  .strict();

export const quoteImportModeSchema = z.enum(QUOTE_IMPORT_MODES);
export const quoteImportBatchStatusSchema = z.enum(QUOTE_IMPORT_BATCH_STATUSES);
export const quoteImportRowStatusSchema = z.enum(QUOTE_IMPORT_ROW_STATUSES);

export const quoteImportRowErrorSchema = z.object({
  rowNumber: z.number().int().positive(),
  field: z.string().optional(),
  reason: z.string().min(1),
});

export const quoteProductImportRowInputSchema = z.object({
  productId: objectIdSchema.optional(),
  variantId: objectIdSchema.optional(),
  rowType: z.enum(['product', 'variant']).optional(),
  sku: z.string().min(1).max(100).optional(),
  productRole: quoteProductRoleSchema.optional(),
  model: z.string().trim().max(100).optional(),
  mpn: optionalMpnSchema,
  barcode: optionalBarcodeSchema,
  gtin: optionalGtinSchema,
  name: z.string().min(1).max(255),
  slug: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  brandName: z.string().max(100).optional(),
  categoryName: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
  status: quoteProductStatusSchema.default(CONTENT_STATUS.DRAFT),
  mrpPaise: z.number().int().nonnegative().optional(),
  sellingPricePaise: z.number().int().nonnegative().optional(),
  imageUrls: z
    .array(z.string().url())
    .max(
      QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT,
      `Product cannot have more than ${QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
    )
    .optional(),
});

export const quoteProductImportUpdateSchema = quoteProductImportRowInputSchema.partial().extend({
  status: quoteProductStatusSchema.optional(),
  description: z.string().max(5000).optional(),
});

export const quoteImportBatchResponseSchema = z.object({
  id: objectIdSchema,
  templateVersion: z.string(),
  mode: quoteImportModeSchema,
  status: quoteImportBatchStatusSchema,
  fileName: z.string().nullable(),
  totalRows: z.number().int().nonnegative(),
  validRows: z.number().int().nonnegative(),
  invalidRows: z.number().int().nonnegative(),
  appliedRows: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const quoteImportBatchDetailResponseSchema = quoteImportBatchResponseSchema.extend({
  errors: z.array(quoteImportRowErrorSchema),
});

export const quoteImportPreviewRequestSchema = z.object({
  mode: quoteImportModeSchema,
  csvContent: z.string().min(1),
  fileName: z.string().max(255).optional(),
});

export const quoteImportPreviewResponseSchema = z.object({
  batchId: objectIdSchema,
  mode: quoteImportModeSchema,
  totalRows: z.number().int().nonnegative(),
  validRows: z.number().int().nonnegative(),
  invalidRows: z.number().int().nonnegative(),
  errors: z.array(quoteImportRowErrorSchema),
  previewRows: z.array(z.record(z.string(), z.unknown())),
});

export const quoteImportConfirmResponseSchema = z.object({
  batchId: objectIdSchema,
  appliedRows: z.number().int().nonnegative(),
  skippedRows: z.number().int().nonnegative(),
  status: quoteImportBatchStatusSchema,
});

export const quoteExportProductsQuerySchema = z.object({
  status: quoteProductStatusSchema.optional(),
  brandId: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  includePricing: z.coerce.boolean().optional().default(false),
});

export type GuestProfileDto = z.infer<typeof guestProfileDtoSchema>;
export type GuestProfileUpdate = z.infer<typeof guestProfileUpdateSchema>;
export type GuestQuotationDetail = z.infer<typeof guestQuotationDetailSchema>;
export type GuestQuotationListResponse = z.infer<typeof guestQuotationListResponseSchema>;
export type QuoteProductImportRowInput = z.infer<typeof quoteProductImportRowInputSchema>;
export type QuoteProductImportUpdate = z.infer<typeof quoteProductImportUpdateSchema>;
export type QuoteImportBatchResponse = z.infer<typeof quoteImportBatchResponseSchema>;
export type QuoteImportPreviewResponse = z.infer<typeof quoteImportPreviewResponseSchema>;
export type QuoteExportProductsQuery = z.infer<typeof quoteExportProductsQuerySchema>;
