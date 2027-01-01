import { z } from 'zod';
import { QUOTE_IMAGE_RIGHTS_STATUS } from '../quote-enums.js';
import { pricingDiscountTypeSchema, pricingResultSchema } from '../quote-pricing.js';
import { objectIdSchema } from './common.js';
import {
  optionalBarcodeSchema,
  optionalGtinSchema,
  optionalMpnSchema,
  quoteProductImageInputSchema,
  quoteProductRelationshipTypeSchema,
  quoteProductRoleSchema,
  quoteProductStatusSchema,
  quoteProductUnitSchema,
  quoteProductVariantInputSchema,
  quoteSlugSchema,
} from './quote-catalogue.js';
import { quoteCategoryResponseSchema } from './quote-categories.js';

export const quoteVariantResponseSchema = z
  .object({
    id: objectIdSchema,
    productId: objectIdSchema,
    sku: z.string().nullable(),
    model: z.string().nullable(),
    mpn: optionalMpnSchema,
    barcode: optionalBarcodeSchema,
    gtin: optionalGtinSchema,
    options: z.record(z.string(), z.unknown()),
    mrpPaise: z.number().int().nonnegative().nullable(),
    offerPricePaise: z.number().int().nonnegative().nullable(),
    discountType: pricingDiscountTypeSchema.nullable(),
    discountValue: z.number().int().nonnegative().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const adminQuoteVariantCreateSchema = quoteProductVariantInputSchema;
export const adminQuoteVariantUpdateSchema = quoteProductVariantInputSchema.partial();

export const quoteImageResponseSchema = z
  .object({
    id: objectIdSchema,
    productId: objectIdSchema,
    variantId: objectIdSchema.nullable(),
    url: z.string().url(),
    altText: z.string(),
    sortOrder: z.number().int().nonnegative(),
    isPrimary: z.boolean(),
    rightsStatus: z.enum(QUOTE_IMAGE_RIGHTS_STATUS),
    createdAt: z.string().datetime(),
  })
  .strict();

export const adminQuoteImageCreateSchema = quoteProductImageInputSchema.extend({
  variantId: objectIdSchema.nullable().optional(),
});
export const adminQuoteImageUpdateSchema = adminQuoteImageCreateSchema.partial();

export const quoteRelationshipResponseSchema = z
  .object({
    id: objectIdSchema,
    sourceProductId: objectIdSchema,
    targetProductId: objectIdSchema,
    relationshipType: quoteProductRelationshipTypeSchema,
    confirmedByAdmin: z.boolean(),
    notes: z.string().nullable(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const adminQuoteRelationshipCreateSchema = z
  .object({
    targetProductId: objectIdSchema,
    relationshipType: quoteProductRelationshipTypeSchema,
    confirmedByAdmin: z.boolean().default(true),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export const adminQuoteRelationshipUpdateSchema = z
  .object({
    relationshipType: quoteProductRelationshipTypeSchema.optional(),
    confirmedByAdmin: z.boolean().optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export const adminQuoteProductUpdateSchema = z
  .object({
    brandId: objectIdSchema.nullable().optional(),
    categoryIds: z.array(objectIdSchema).optional(),
    templateId: objectIdSchema.nullable().optional(),
    name: z.string().trim().min(1).max(255).optional(),
    slug: quoteSlugSchema.optional(),
    productRole: quoteProductRoleSchema.optional(),
    model: z.string().trim().max(100).nullable().optional(),
    modelId: objectIdSchema.nullable().optional(),
    mpn: optionalMpnSchema,
    barcode: optionalBarcodeSchema,
    gtin: optionalGtinSchema,
    compatibleModelIds: z.array(objectIdSchema).max(50).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    unit: quoteProductUnitSchema.optional(),
    unitId: objectIdSchema.nullable().optional(),
    specifications: z.record(z.string(), z.unknown()).optional(),
    specReviewRequired: z.boolean().optional(),
    status: quoteProductStatusSchema.optional(),
    mrpPaise: z.number().int().nonnegative().optional(),
    offerPricePaise: z.number().int().nonnegative().optional(),
    discountType: pricingDiscountTypeSchema.optional(),
    discountValue: z.number().int().nonnegative().optional(),
  })
  .strict();

export const quoteProductListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    q: z.string().trim().max(100).optional(),
    brandId: objectIdSchema.optional(),
    categoryId: objectIdSchema.optional(),
    status: quoteProductStatusSchema.optional(),
    productRole: quoteProductRoleSchema.optional(),
  })
  .strict();

export const adminQuoteProductListItemSchema = z
  .object({
    id: objectIdSchema,
    brandId: objectIdSchema.nullable(),
    templateId: objectIdSchema.nullable().optional(),
    name: z.string(),
    slug: z.string(),
    productRole: quoteProductRoleSchema.optional(),
    model: z.string().nullable(),
    mpn: optionalMpnSchema,
    barcode: optionalBarcodeSchema,
    gtin: optionalGtinSchema,
    unit: z.string(),
    specReviewRequired: z.boolean().optional(),
    status: quoteProductStatusSchema,
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: pricingDiscountTypeSchema,
    discountValue: z.number().int().nonnegative(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const adminQuoteProductListResponseSchema = z
  .object({
    items: z.array(adminQuoteProductListItemSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

const adminBrandRefSchema = z.object({
  id: objectIdSchema,
  name: z.string(),
  slug: z.string(),
  aliases: z.array(z.string()).optional(),
});

export const adminQuoteProductDetailResponseSchema = adminQuoteProductListItemSchema
  .extend({
    modelId: objectIdSchema.nullable().optional(),
    compatibleModelIds: z.array(objectIdSchema).optional(),
    description: z.string().nullable(),
    unitId: objectIdSchema.nullable().optional(),
    specifications: z.record(z.string(), z.unknown()),
    brand: adminBrandRefSchema.nullable(),
    categories: z.array(quoteCategoryResponseSchema),
    variants: z.array(quoteVariantResponseSchema),
    images: z.array(quoteImageResponseSchema),
    relationships: z.array(quoteRelationshipResponseSchema),
    effectivePricing: pricingResultSchema,
  })
  .strict();

export type QuoteVariantResponse = z.infer<typeof quoteVariantResponseSchema>;
export type QuoteImageResponse = z.infer<typeof quoteImageResponseSchema>;
export type QuoteRelationshipResponse = z.infer<typeof quoteRelationshipResponseSchema>;
export type AdminQuoteProductListItem = z.infer<typeof adminQuoteProductListItemSchema>;
export type AdminQuoteProductListResponse = z.infer<typeof adminQuoteProductListResponseSchema>;
export type AdminQuoteProductUpdate = z.input<typeof adminQuoteProductUpdateSchema>;
export type AdminQuoteVariantCreate = z.input<typeof adminQuoteVariantCreateSchema>;
export type AdminQuoteRelationshipCreate = z.input<typeof adminQuoteRelationshipCreateSchema>;
export type AdminQuoteRelationshipUpdate = z.input<typeof adminQuoteRelationshipUpdateSchema>;
export type AdminQuoteProductDetailResponse = z.infer<typeof adminQuoteProductDetailResponseSchema>;
