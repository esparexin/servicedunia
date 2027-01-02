import { z } from 'zod';
import { CONTENT_STATUS } from '../enums.js';
import {
  QUOTE_IMAGE_RIGHTS_STATUS,
  QUOTE_PRODUCT_IMAGE_LIMITS,
  QUOTE_PRODUCT_RELATIONSHIP_TYPES,
  QUOTE_PRODUCT_ROLE,
  QUOTE_PRODUCT_SORTS,
  type QuoteProductRole,
} from '../quote-enums.js';
import { pricingDiscountTypeSchema } from '../quote-pricing.js';
import { objectIdSchema, verificationSourceSchema } from './common.js';

const PRODUCT_ROLE_VALUES = Object.values(QUOTE_PRODUCT_ROLE) as [
  QuoteProductRole,
  ...QuoteProductRole[],
];
const CONTENT_STATUS_ENUM = z.enum([
  CONTENT_STATUS.DRAFT,
  CONTENT_STATUS.PUBLISHED,
  CONTENT_STATUS.ARCHIVED,
]);

export const quoteSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must contain only lowercase alphanumeric characters and single hyphens',
  });

/** Generates a URL-safe lowercase hyphenated slug matching quoteSlugSchema. */
export function quoteSlugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Validates a slug against quoteSlugSchema and returns the first error message or null. */
export function validateQuoteSlug(value: string): string | null {
  const result = quoteSlugSchema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Invalid slug');
}

export const quoteProductRoleSchema = z.enum(PRODUCT_ROLE_VALUES);
export const quoteProductStatusSchema = CONTENT_STATUS_ENUM;
export const quoteProductUnitSchema = z.string().trim().min(1).max(50).default('piece');
export const optionalMpnSchema = z.string().trim().min(1).max(100).nullable().optional();
export const optionalBarcodeSchema = z.string().trim().min(1).max(64).nullable().optional();
export const optionalGtinSchema = z
  .string()
  .trim()
  .regex(/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/, {
    message: 'GTIN must be an 8, 12, 13, or 14 digit numeric code',
  })
  .nullable()
  .optional();

export const quoteProductVariantInputSchema = z
  .object({
    sku: z.string().trim().min(1).max(100).nullable().optional(),
    model: z.string().trim().max(100).nullable().optional(),
    mpn: optionalMpnSchema,
    barcode: optionalBarcodeSchema,
    gtin: optionalGtinSchema,
    options: z.record(z.string(), z.unknown()).default({}),
    mrpPaise: z.number().int().nonnegative().nullable().optional(),
    offerPricePaise: z.number().int().nonnegative().nullable().optional(),
    discountType: pricingDiscountTypeSchema.nullable().optional(),
    discountValue: z.number().int().nonnegative().nullable().optional(),
  })
  .strict();

export const quoteProductImageInputSchema = z
  .object({
    public_id: z.string().trim().min(1).max(240).optional(),
    url: z.string().url(),
    altText: z.string().trim().max(255).default(''),
    sortOrder: z.number().int().nonnegative().default(0),
    isPrimary: z.boolean().default(false),
    rightsStatus: z.enum(QUOTE_IMAGE_RIGHTS_STATUS).default('manual_upload'),
  })
  .strict();

export const quoteProductRelationshipTypeSchema = z.enum(QUOTE_PRODUCT_RELATIONSHIP_TYPES);

export const quoteProductSharedMetadataShape = {
  brandId: objectIdSchema.nullable().optional(),
  templateId: objectIdSchema.nullable().optional(),
  productRole: quoteProductRoleSchema.optional(),
  model: z.string().trim().max(100).nullable().optional(),
  modelId: objectIdSchema.nullable().optional(),
  mpn: optionalMpnSchema,
  barcode: optionalBarcodeSchema,
  gtin: optionalGtinSchema,
  compatibleModelIds: z.array(objectIdSchema).max(50).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  features: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  unitId: objectIdSchema.nullable().optional(),
  specReviewRequired: z.boolean().optional(),
  verificationSources: z.array(verificationSourceSchema).max(6).optional(),
  lastVerifiedAt: z.string().trim().max(40).nullable().optional(),
};

export const adminQuoteProductCreateSchema = z
  .object({
    ...quoteProductSharedMetadataShape,
    categoryIds: z.array(objectIdSchema).default([]),
    name: z.string().trim().min(1).max(255),
    slug: quoteSlugSchema,
    unit: quoteProductUnitSchema,
    specifications: z.record(z.string(), z.unknown()).default({}),
    status: quoteProductStatusSchema.default(CONTENT_STATUS.DRAFT),
    mrpPaise: z.number().int().nonnegative().default(0),
    offerPricePaise: z.number().int().nonnegative().default(0),
    discountType: pricingDiscountTypeSchema.default('none'),
    discountValue: z.number().int().nonnegative().default(0),
    variants: z.array(quoteProductVariantInputSchema).default([]),
    images: z
      .array(quoteProductImageInputSchema)
      .max(
        QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT,
        `Product cannot have more than ${QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
      )
      .default([]),
  })
  .strict()
  .refine((data) => data.mrpPaise === 0 || data.offerPricePaise <= data.mrpPaise, {
    message: 'Base offer price cannot exceed base MRP',
    path: ['offerPricePaise'],
  })
  .refine(
    (data) =>
      data.status !== CONTENT_STATUS.PUBLISHED ||
      (data.images.length >= QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED &&
        data.images.length <= QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT),
    {
      message: `Published products cannot exceed ${QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images (minimum ${QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED})`,
      path: ['images'],
    },
  );

const publicRefSchema = z.object({
  id: objectIdSchema,
  name: z.string(),
  slug: z.string(),
});

/**
 * Public product DTO strictly omits all pricing and discount fields
 * (`mrpPaise`, `offerPricePaise`, `discountType`, `discountValue`).
 */
export const publicQuoteProductSchema = z
  .object({
    id: objectIdSchema,
    slug: z.string(),
    name: z.string(),
    productRole: quoteProductRoleSchema.optional(),
    model: z.string().nullable(),
    mpn: z.string().optional(),
    barcode: z.string().optional(),
    gtin: z.string().optional(),
    description: z.string().nullable(),
    features: z.array(z.string()).optional(),
    unit: z.string(),
    specifications: z.record(z.string(), z.unknown()),
    brand: publicRefSchema.nullable(),
    categories: z.array(publicRefSchema),
    variants: z.array(
      z.object({
        id: objectIdSchema,
        sku: z.string().nullable(),
        model: z.string().nullable(),
        mpn: z.string().optional(),
        barcode: z.string().optional(),
        gtin: z.string().optional(),
        options: z.record(z.string(), z.unknown()),
      }),
    ),
    images: z.array(
      z.object({
        url: z.string(),
        altText: z.string(),
        isPrimary: z.boolean(),
      }),
    ),
    updatedAt: z.string().datetime().optional(),
  })
  .strict();

export const publicQuoteBrandListResponseSchema = z
  .object({
    items: z.array(publicRefSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const publicQuoteProductListResponseSchema = z
  .object({
    items: z.array(publicQuoteProductSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const publicQuoteProductSortSchema = z.enum(QUOTE_PRODUCT_SORTS);

export const publicQuoteCatalogueFilterShape = {
  q: z.string().trim().max(100).optional(),
  brandId: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  brandSlug: quoteSlugSchema.optional(),
  categorySlug: quoteSlugSchema.optional(),
  specs: z.string().trim().max(500).optional(),
};

export const publicQuoteProductQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    ...publicQuoteCatalogueFilterShape,
    sort: publicQuoteProductSortSchema.optional(),
  })
  .strict();

export const publicQuoteRecommendationItemSchema = z
  .object({
    relationshipType: quoteProductRelationshipTypeSchema,
    product: publicQuoteProductSchema,
    notes: z.string().nullable().optional(),
  })
  .strict();

export const publicQuoteRecommendationListResponseSchema = z.array(
  publicQuoteRecommendationItemSchema,
);

export type QuoteProductVariantInput = z.infer<typeof quoteProductVariantInputSchema>;
export type QuoteProductImageInput = z.infer<typeof quoteProductImageInputSchema>;
export type AdminQuoteProductCreate = z.infer<typeof adminQuoteProductCreateSchema>;
export type PublicQuoteProductDto = z.infer<typeof publicQuoteProductSchema>;
export type PublicQuoteBrandListResponse = z.infer<typeof publicQuoteBrandListResponseSchema>;
export type PublicQuoteProductListResponse = z.infer<typeof publicQuoteProductListResponseSchema>;
export type PublicQuoteProductQuery = z.infer<typeof publicQuoteProductQuerySchema>;
export type PublicQuoteRecommendationItem = z.infer<typeof publicQuoteRecommendationItemSchema>;
