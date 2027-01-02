import { z } from 'zod';
import { MEDIA_LIMITS, PAGINATION_DEFAULTS, SEO_LIMITS } from '../enums.js';
import { isPermittedCanonicalUrl, normalizeCanonicalUrl } from '../canonical-url.js';

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID');

const IMAGE_URL_RE = /^(?:https?:\/\/|\/)/i;

export const galleryImageSchema = z.object({
  public_id: z.string().trim().min(1).max(240).optional(),
  secure_url: z
    .string()
    .trim()
    .min(1, 'Image URL is required')
    .max(500)
    .refine((value) => IMAGE_URL_RE.test(value), 'Image URL must be an HTTP(S) URL or site-relative path'),
  alt: z
    .string()
    .trim()
    .min(1, 'Descriptive alt text is required')
    .max(MEDIA_LIMITS.ALT_MAX, `Alt text must be ${MEDIA_LIMITS.ALT_MAX} characters or fewer`),
  order: z.number().int().min(0).max(100).default(0),
  width: z.number().int().min(1).max(10000).optional(),
  height: z.number().int().min(1).max(10000).optional(),
});

export const galleryListSchema = z.array(galleryImageSchema).max(MEDIA_LIMITS.MAX_GALLERY_IMAGES);
export const heroGalleryListSchema = z.array(galleryImageSchema).max(MEDIA_LIMITS.MAX_HERO_IMAGES);

export const mediaUploadResultSchema = z.object({
  url: z.string().trim().min(1).max(500),
  public_id: z.string().trim().min(1).max(240),
  width: z.number().int().min(1).max(10000).optional(),
  height: z.number().int().min(1).max(10000).optional(),
});

export const mediaCleanupSchema = z.object({
  public_id: z
    .string()
    .trim()
    .min(1, 'public_id is required')
    .max(240)
    .refine((v) => v.startsWith('servicedunia/'), 'Only ServiceDunia media assets can be cleaned up'),
});

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  pages: z.number().int().min(1),
});

export function paginatedListSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    pagination: paginationMetaSchema,
  });
}

export function itemsListResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({ items: z.array(itemSchema) }).strict();
}

export type GalleryImageDto = z.infer<typeof galleryImageSchema>;
export type MediaUploadResultDto = z.infer<typeof mediaUploadResultSchema>;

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

export const verificationSourceSchema = z.object({
  label: z.string().trim().min(1, 'Source label is required').max(120),
  url: z
    .string()
    .trim()
    .url('Source URL must be a valid HTTP(S) URL')
    .max(400)
    .refine((value) => /^https?:\/\//i.test(value), 'Source URL must use http or https'),
});

export type VerificationSourceDto = z.infer<typeof verificationSourceSchema>;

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
