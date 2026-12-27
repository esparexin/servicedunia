import { z } from 'zod';
import { PAGINATION_DEFAULTS, SEO_LIMITS } from '../enums.js';
import { isPermittedCanonicalUrl, normalizeCanonicalUrl } from '../canonical-url.js';

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID');

export const seoSchema = z
  .object({
    metaTitle: z
      .string()
      .trim()
      .min(1, 'metaTitle cannot be empty')
      .max(SEO_LIMITS.TITLE_MAX, `metaTitle must be ${SEO_LIMITS.TITLE_MAX} characters or fewer`),
    metaDescription: z
      .string()
      .trim()
      .min(1, 'metaDescription cannot be empty')
      .max(
        SEO_LIMITS.DESCRIPTION_MAX,
        `metaDescription must be ${SEO_LIMITS.DESCRIPTION_MAX} characters or fewer`,
      ),
    keywords: z.array(z.string().trim().min(1)).optional(),
    canonicalUrl: z
      .string()
      .trim()
      .refine((v) => isPermittedCanonicalUrl(v), {
        message: 'Canonical URL must reference a valid public www.servicedunia.com path',
      })
      .transform((v) => (v ? (normalizeCanonicalUrl(v) ?? v) : v))
      .optional(),
    ogTitle: z.string().trim().max(SEO_LIMITS.TITLE_MAX).optional(),
    ogDescription: z.string().trim().max(SEO_LIMITS.DESCRIPTION_MAX).optional(),
    ogImage: z.string().trim().optional(),
  })
  .partial();

export const locationSchema = z
  .object({
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    pincode: z.string().trim().optional(),
    geo: z
      .object({
        lat: z.number().optional(),
        lng: z.number().optional(),
      })
      .optional(),
  })
  .optional();

export const faqItemSchema = z.object({
  question: z.string().trim().min(1, 'FAQ question is required'),
  answer: z.string().trim().min(1, 'FAQ answer is required'),
});

export const reviewSummarySchema = z
  .object({
    ratingValue: z.number().min(0).max(5).optional(),
    reviewCount: z.number().int().min(0).optional(),
  })
  .optional();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.DEFAULT_LIMIT),
  q: z.string().trim().max(120).optional(),
  sortBy: z.string().trim().max(40).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationQueryInput = z.infer<typeof paginationQuerySchema>;

export type SeoDto = z.infer<typeof seoSchema>;
export type LocationDto = NonNullable<z.infer<typeof locationSchema>>;
export type FaqItemDto = z.infer<typeof faqItemSchema>;
export type ReviewSummaryDto = NonNullable<z.infer<typeof reviewSummarySchema>>;
