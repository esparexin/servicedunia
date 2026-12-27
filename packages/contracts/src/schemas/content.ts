import { z } from 'zod';
import {
  ABOUT_STATUS,
  BOOKING_STATUS,
  CONTENT_STATUS,
  CONTENT_TYPES,
  PUBLICATION_ENTITY_TYPES,
  SEO_LIMITS,
  type AboutStatus,
  type BookingStatus,
  type ContentStatus,
  type ContentType,
  type PublicationEntityType,
} from '../enums.js';
import { faqItemSchema, objectIdSchema, seoSchema, type FaqItemDto, type ReviewSummaryDto, type SeoDto } from './common.js';
import { isTrustedGoogleMapsEmbedUrl, isValidGoogleMapsLink } from '../settings.js';
import type { PaginationMeta } from '../responses.js';

export const createBlogSchema = z.object({
  title: z.string().trim().min(1, 'Blog title is required').max(200),
  content: z.string().trim().min(1, 'Blog content is required'),
  excerpt: z.string().trim().max(500).optional(),
  quickAnswer: z.string().trim().max(400).optional(),
  image: z.string().trim().max(500).optional(),
  imageAlt: z.string().trim().max(180).optional(),
  contentType: z.enum([CONTENT_TYPES.BLOG, CONTENT_TYPES.KNOWLEDGE_BASE, CONTENT_TYPES.TROUBLESHOOTING]).optional(),
  navVisible: z.boolean().optional(),
  status: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]).optional(),
  seoTitle: z.string().trim().max(SEO_LIMITS.TITLE_MAX).optional(),
  seoDescription: z.string().trim().max(SEO_LIMITS.DESCRIPTION_MAX).optional(),
  seo: seoSchema.optional(),
  faqItems: z.array(faqItemSchema).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  relatedServiceSlugs: z.array(z.string().trim().min(1).max(120)).max(8).optional(),
  relatedBrandSlugs: z.array(z.string().trim().min(1).max(80)).max(25).optional(),
  author: z.string().trim().max(100).optional(),
});

export const updateBlogSchema = createBlogSchema.partial();

export type CreateBlogInput = z.infer<typeof createBlogSchema>;
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;

export interface BlogDto {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  quickAnswer?: string;
  content: string;
  image: string;
  imageAlt?: string;
  contentType?: ContentType;
  navVisible?: boolean;
  status: ContentStatus;
  isPublished?: boolean;
  seoTitle: string;
  seoDescription: string;
  seo?: SeoDto;
  faqItems?: FaqItemDto[];
  tags?: string[];
  relatedServiceSlugs?: string[];
  relatedBrandSlugs?: string[];
  reviewSummary?: ReviewSummaryDto;
  author: string;
  createdAt: string;
  updatedAt?: string;
}

export const updateAboutSchema = z.object({
  description: z.string().trim().min(1, 'Description is required'),
  mission: z.string().trim().max(2000).optional(),
  vision: z.string().trim().max(2000).optional(),
  serviceArea: z.string().trim().max(500).optional(),
  image: z.string().trim().max(500).optional(),
  status: z.enum([ABOUT_STATUS.DRAFT, ABOUT_STATUS.PUBLISHED]).optional(),
});

export type UpdateAboutInput = z.infer<typeof updateAboutSchema>;

export const updatePublicationStatusSchema = z.object({
  status: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]),
});

export const updateAboutStatusSchema = z.object({
  status: z.enum([ABOUT_STATUS.DRAFT, ABOUT_STATUS.PUBLISHED]),
});

export const bulkPublicationStatusSchema = z.object({
  ids: z.array(objectIdSchema).min(1, 'Select at least one record').max(100),
  status: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]),
});

export type UpdatePublicationStatusInput = z.infer<typeof updatePublicationStatusSchema>;
export type UpdateAboutStatusInput = z.infer<typeof updateAboutStatusSchema>;
export type BulkPublicationStatusInput = z.infer<typeof bulkPublicationStatusSchema>;

export interface BulkPublicationResultDto {
  status: ContentStatus;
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

export interface AboutDto {
  _id?: string;
  description: string;
  mission?: string;
  vision?: string;
  serviceArea?: string;
  image?: string;
  status: AboutStatus;
}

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

export const serviceAreaSchema = z.object({
  name: z.string().trim().min(1, 'Area name is required').max(80),
  slug: z.string().trim().max(90).optional(),
  mandal: z.string().trim().max(80).default(''),
  district: z.string().trim().max(80).default(''),
  state: z.string().trim().max(80).default(''),
  aliases: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  geoNote: z.string().trim().max(240).default(''),
  status: z
    .enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED])
    .default(CONTENT_STATUS.DRAFT),
  isPrimary: z.boolean().default(false),
});

export type ServiceAreaDto = z.infer<typeof serviceAreaSchema>;

export interface SiteSettingsDto {
  headerLogo?: string;
  footerLogo?: string;
  favicon?: string;
  brandName?: string;
  phoneDisplay?: string;
  whatsappNumber?: string;
  whatsappDiagnosisMessage?: string;
  email?: string;
  streetAddress?: string;
  city?: string;
  district?: string;
  state?: string;
  stateCode?: string;
  postalCode?: string;
  openingHoursLabel?: string;
  googleMapsUrl?: string;
  googleMapsEmbedUrl?: string;
  googleBusinessProfileUrl?: string;
  serviceAreas?: ServiceAreaDto[];
  gtmId?: string;
  ga4MeasurementId?: string;
  gscVerification?: string;
  bingVerification?: string;
  updatedAt?: string;
}

export const updateSiteSettingsSchema = z.object({
  brandName: z.string().trim().max(120).optional(),
  phoneDisplay: z.string().trim().max(40).optional(),
  whatsappNumber: z.string().trim().max(25).optional(),
  whatsappDiagnosisMessage: z.string().trim().max(300).optional(),
  email: z.string().trim().max(120).optional(),
  streetAddress: z.string().trim().max(200).optional(),
  city: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  stateCode: z.string().trim().max(10).optional(),
  postalCode: z.string().trim().max(20).optional(),
  openingHoursLabel: z.string().trim().max(120).optional(),
  googleMapsUrl: z.string().trim().max(1000).refine(isValidGoogleMapsLink, 'Google Maps URL must be an HTTPS link on a trusted Google Maps domain.').optional(),
  googleMapsEmbedUrl: z.string().trim().max(1500).refine(isTrustedGoogleMapsEmbedUrl, 'Google Maps Embed URL must use https://www.google.com/maps/embed or output=embed.').optional(),
  googleBusinessProfileUrl: z.string().trim().max(500).refine(isValidGoogleMapsLink, 'Google Business Profile URL must be an HTTPS link on a trusted Google domain.').optional(),
  serviceAreas: z.array(serviceAreaSchema).max(50).optional(),
  gtmId: z.string().trim().max(40).optional(),
  ga4MeasurementId: z.string().trim().max(40).optional(),
  gscVerification: z.string().trim().max(120).optional(),
  bingVerification: z.string().trim().max(120).optional(),
});

export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;

export interface DashboardStatsDto {
  totalServices: number;
  totalBlogs: number;
  totalInquiries: number;
  pendingInquiries: number;
  completedBookings?: number;
  monthlyBookingsChart?: Array<{ month: string; count: number }>;
  systemStatus: string;
  totalCustomers?: number;
  totalJobSheets?: number;
  pendingApprovals?: number;
  activeRepairs?: number;
}
