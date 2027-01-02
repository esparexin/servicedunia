import { z } from 'zod';
import { CONTENT_STATUS } from '../enums.js';
import { objectIdSchema, seoSchema } from './common.js';
import { quoteSlugSchema } from './quote-catalogue.js';

const QUOTE_CATEGORY_STATUS_ENUM = z.enum([
  CONTENT_STATUS.DRAFT,
  CONTENT_STATUS.PUBLISHED,
  CONTENT_STATUS.ARCHIVED,
]);

export const categorySpecDefaultsValueSchema = z.union([
  z.string().trim().min(1).max(100),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().trim().min(1).max(100)).min(1).max(20),
]);
export const categorySpecDefaultsSchema = z.record(
  z.string().trim().min(1).max(100),
  categorySpecDefaultsValueSchema,
);

export const optionalQuoteCategoryImageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => /^https?:\/\/[^\s]+$/i.test(val) || val.startsWith('/uploads/'), {
    message: 'Image URL must be an http(s) URL or site-relative upload path',
  })
  .nullable()
  .optional();

export const adminQuoteCategoryCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: quoteSlugSchema,
    parentId: objectIdSchema.nullable().optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: optionalQuoteCategoryImageUrlSchema,
    imageAlt: z.string().trim().max(255).nullable().optional(),
    seo: seoSchema.optional(),
    displayOrder: z.number().int().min(0).max(10000).optional(),
    inheritParentAttributes: z.boolean().optional(),
    specDefaults: categorySpecDefaultsSchema.nullable().optional(),
    status: QUOTE_CATEGORY_STATUS_ENUM.optional(),
  })
  .strict();

export const adminQuoteCategoryUpdateSchema = adminQuoteCategoryCreateSchema.partial();

export const quoteCategoryResponseSchema = z
  .object({
    id: objectIdSchema,
    name: z.string(),
    slug: z.string(),
    parentId: objectIdSchema.nullable(),
    description: z.string().nullable().optional(),
    imageUrl: z.string().nullable().optional(),
    imageAlt: z.string().nullable().optional(),
    seo: seoSchema.optional(),
    displayOrder: z.number().int().nonnegative().optional(),
    inheritParentAttributes: z.boolean().optional(),
    specDefaults: categorySpecDefaultsSchema.optional(),
    status: QUOTE_CATEGORY_STATUS_ENUM,
    productCount: z.number().int().nonnegative().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const quoteCategoryListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    q: z.string().trim().max(100).optional(),
    parentId: objectIdSchema.nullable().optional(),
    status: z
      .enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED, 'all'])
      .optional(),
  })
  .strict();

export const quoteCategoryListResponseSchema = z
  .object({
    items: z.array(quoteCategoryResponseSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const publicQuoteCategoryDetailSchema = z
  .object({
    category: quoteCategoryResponseSchema,
    ancestors: z.array(quoteCategoryResponseSchema),
    children: z.array(quoteCategoryResponseSchema),
  })
  .strict();

export type AdminQuoteCategoryCreate = z.infer<typeof adminQuoteCategoryCreateSchema>;
export type AdminQuoteCategoryUpdate = z.infer<typeof adminQuoteCategoryUpdateSchema>;
export type QuoteCategoryResponse = z.infer<typeof quoteCategoryResponseSchema>;
export type QuoteCategoryListQuery = z.infer<typeof quoteCategoryListQuerySchema>;
export type QuoteCategoryListResponse = z.infer<typeof quoteCategoryListResponseSchema>;
export type PublicQuoteCategoryDetail = z.infer<typeof publicQuoteCategoryDetailSchema>;
