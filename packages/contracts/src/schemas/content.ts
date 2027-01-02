import { z } from 'zod';
import {
  ABOUT_STATUS,
  BOOKING_STATUS,
  CONTENT_STATUS,
  CONTENT_TYPES,
  SEO_LIMITS,
  type BookingStatus,
  type PublicationEntityType,
} from '../enums.js';
import {
  faqItemSchema,
  galleryListSchema,
  objectIdSchema,
  reviewSummarySchema,
  seoSchema,
  verificationSourceSchema,
} from './common.js';
import {
  KNOWLEDGE_TOPICS,
  OS_PLATFORMS,
  SAFETY_SCOPES,
  type KnowledgeTopic,
  type OsPlatform,
  type SafetyScope,
} from '../knowledge.js';
import type { PaginationMeta } from '../responses.js';

const CONTENT_STATUS_ENUM = z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]);
const CONTENT_TYPE_ENUM = z.enum([CONTENT_TYPES.BLOG, CONTENT_TYPES.KNOWLEDGE_BASE, CONTENT_TYPES.TROUBLESHOOTING]);
const ABOUT_STATUS_ENUM = z.enum([ABOUT_STATUS.DRAFT, ABOUT_STATUS.PUBLISHED]);
const KNOWLEDGE_TOPIC_ENUM = z.enum(Object.values(KNOWLEDGE_TOPICS) as [KnowledgeTopic, ...KnowledgeTopic[]]);
const OS_PLATFORM_ENUM = z.enum(Object.values(OS_PLATFORMS) as [OsPlatform, ...OsPlatform[]]);
const SAFETY_SCOPE_ENUM = z.enum(Object.values(SAFETY_SCOPES) as [SafetyScope, ...SafetyScope[]]);

export const createBlogSchema = z.object({
  title: z.string().trim().min(1, 'Blog title is required').max(200),
  content: z.string().trim().min(1, 'Blog content is required'),
  excerpt: z.string().trim().max(500).optional(),
  quickAnswer: z.string().trim().max(400).optional(),
  image: z.string().trim().max(500).optional(),
  imageAlt: z.string().trim().max(180).optional(),
  images: galleryListSchema.optional(),
  contentType: CONTENT_TYPE_ENUM.optional(),
  topic: KNOWLEDGE_TOPIC_ENUM.optional(),
  osPlatforms: z.array(OS_PLATFORM_ENUM).max(4).optional(),
  safetyScope: SAFETY_SCOPE_ENUM.optional(),
  dataPreservationNotice: z.string().trim().max(400).optional(),
  navVisible: z.boolean().optional(),
  status: CONTENT_STATUS_ENUM.optional(),
  seoTitle: z.string().trim().max(SEO_LIMITS.TITLE_MAX).optional(),
  seoDescription: z.string().trim().max(SEO_LIMITS.DESCRIPTION_MAX).optional(),
  seo: seoSchema.optional(),
  faqItems: z.array(faqItemSchema).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  relatedServiceSlugs: z.array(z.string().trim().min(1).max(120)).max(8).optional(),
  relatedBrandSlugs: z.array(z.string().trim().min(1).max(80)).max(25).optional(),
  relatedModelIds: z.array(objectIdSchema).max(25).optional(),
  relatedBlogSlugs: z.array(z.string().trim().min(1).max(160)).max(8).optional(),
  lastVerifiedAt: z.string().trim().max(40).optional(),
  reviewedBy: z.string().trim().max(100).optional(),
  verificationSources: z.array(verificationSourceSchema).max(6).optional(),
  author: z.string().trim().max(100).optional(),
});

export const updateBlogSchema = createBlogSchema.partial();
export type CreateBlogInput = z.infer<typeof createBlogSchema>;
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;

export const blogDtoSchema = z.object({
  _id: z.string(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string().default(''),
  quickAnswer: z.string().optional(),
  content: z.string(),
  image: z.string().default(''),
  imageAlt: z.string().optional(),
  images: galleryListSchema.optional(),
  contentType: CONTENT_TYPE_ENUM.optional(),
  topic: KNOWLEDGE_TOPIC_ENUM.optional(),
  osPlatforms: z.array(OS_PLATFORM_ENUM).optional(),
  safetyScope: SAFETY_SCOPE_ENUM.optional(),
  dataPreservationNotice: z.string().optional(),
  navVisible: z.boolean().optional(),
  status: CONTENT_STATUS_ENUM,
  isPublished: z.boolean().optional(),
  seoTitle: z.string().default(''),
  seoDescription: z.string().default(''),
  seo: seoSchema.optional(),
  faqItems: z.array(faqItemSchema).optional(),
  tags: z.array(z.string()).optional(),
  relatedServiceSlugs: z.array(z.string()).optional(),
  relatedBrandSlugs: z.array(z.string()).optional(),
  relatedModelIds: z.array(z.string()).optional(),
  relatedBlogSlugs: z.array(z.string()).optional(),
  lastVerifiedAt: z.string().optional(),
  reviewedBy: z.string().optional(),
  verificationSources: z.array(verificationSourceSchema).optional(),
  reviewSummary: reviewSummarySchema,
  author: z.string().default('ServiceDunia Team'),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
});

export type BlogDto = z.infer<typeof blogDtoSchema>;

export const updateAboutSchema = z.object({
  description: z.string().trim().min(1, 'Description is required'),
  mission: z.string().trim().max(2000).optional(),
  vision: z.string().trim().max(2000).optional(),
  serviceArea: z.string().trim().max(500).optional(),
  image: z.string().trim().max(500).optional(),
  images: galleryListSchema.optional(),
  status: ABOUT_STATUS_ENUM.optional(),
});

export type UpdateAboutInput = z.infer<typeof updateAboutSchema>;

export const aboutDtoSchema = z.object({
  _id: z.string().optional(),
  description: z.string(),
  mission: z.string().optional(),
  vision: z.string().optional(),
  serviceArea: z.string().optional(),
  image: z.string().optional(),
  images: galleryListSchema.optional(),
  status: ABOUT_STATUS_ENUM,
  updatedAt: z.string().optional(),
});

export type AboutDto = z.infer<typeof aboutDtoSchema>;

export const updatePublicationStatusSchema = z.object({ status: CONTENT_STATUS_ENUM });
export const updateAboutStatusSchema = z.object({ status: ABOUT_STATUS_ENUM });
export const bulkPublicationStatusSchema = z.object({
  ids: z.array(objectIdSchema).min(1, 'Select at least one record').max(100),
  status: CONTENT_STATUS_ENUM,
});

export type UpdatePublicationStatusInput = z.infer<typeof updatePublicationStatusSchema>;
export type UpdateAboutStatusInput = z.infer<typeof updateAboutStatusSchema>;
export type BulkPublicationStatusInput = z.infer<typeof bulkPublicationStatusSchema>;

export interface BulkPublicationResultDto {
  status: z.infer<typeof CONTENT_STATUS_ENUM>;
  updatedCount: number;
  unchangedCount: number;
  failed: Array<{ id: string; reason: string }>;
}

export interface PublicationAuditLogDto {
  _id: string;
  entityType: PublicationEntityType;
  entityId: string;
  entitySlug?: string;
  entityTitle?: string;
  previousStatus: string;
  nextStatus: string;
  mode: 'SINGLE' | 'BULK';
  actorEmail?: string;
  createdAt: string;
}

export const bulkPublicationResultDtoSchema = z.object({
  status: CONTENT_STATUS_ENUM,
  updatedCount: z.number().int().nonnegative(),
  unchangedCount: z.number().int().nonnegative(),
  failed: z.array(z.object({ id: z.string(), reason: z.string() })),
});

export const publicationAuditLogDtoSchema = z.object({
  _id: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  entitySlug: z.string().optional(),
  entityTitle: z.string().optional(),
  previousStatus: z.string(),
  nextStatus: z.string(),
  mode: z.enum(['SINGLE', 'BULK']),
  actorEmail: z.string().optional(),
  createdAt: z.string(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum([
    BOOKING_STATUS.PENDING,
    BOOKING_STATUS.ASSIGNED,
    BOOKING_STATUS.CONTACTED,
    BOOKING_STATUS.IN_PROGRESS,
    BOOKING_STATUS.COMPLETED,
    BOOKING_STATUS.CANCELLED,
  ]),
});

export const historicalBookingDtoSchema = z.object({
  _id: z.string(),
  customerName: z.string(),
  phone: z.string(),
  service: z
    .union([z.object({ _id: z.string(), title: z.string(), slug: z.string() }), z.string()])
    .nullable()
    .optional(),
  message: z.string().optional(),
  status: z.enum([
    BOOKING_STATUS.PENDING,
    BOOKING_STATUS.ASSIGNED,
    BOOKING_STATUS.CONTACTED,
    BOOKING_STATUS.IN_PROGRESS,
    BOOKING_STATUS.COMPLETED,
    BOOKING_STATUS.CANCELLED,
  ]),
  source: z.string().optional(),
  createdAt: z.string(),
});

export const historicalBookingsListDtoSchema = z.object({
  bookings: z.array(historicalBookingDtoSchema),
  pagination: z.object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
    pages: z.number().int().min(1),
  }),
});

export interface HistoricalBookingDto {
  _id: string;
  customerName: string;
  phone: string;
  service?: { _id: string; title: string; slug: string } | string | null;
  message?: string;
  status: BookingStatus;
  source?: string;
  createdAt: string;
}

export interface HistoricalBookingsListDto {
  bookings: HistoricalBookingDto[];
  pagination: PaginationMeta;
}
