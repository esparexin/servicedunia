import { z } from 'zod';
import { ABOUT_STATUS, BOOKING_STATUS, SEO_LIMITS, type AboutStatus, type BookingStatus } from '../enums.js';
import { seoSchema, type FaqItemDto, type ReviewSummaryDto, type SeoDto } from './common.js';
import type { PaginationMeta } from '../responses.js';

export const createBlogSchema = z.object({
  title: z.string().trim().min(1, 'Blog title is required').max(200),
  content: z.string().trim().min(1, 'Blog content is required'),
  excerpt: z.string().trim().max(500).optional(),
  image: z.string().trim().max(500).optional(),
  isPublished: z.boolean().optional(),
  seoTitle: z.string().trim().max(SEO_LIMITS.TITLE_MAX).optional(),
  seoDescription: z.string().trim().max(SEO_LIMITS.DESCRIPTION_MAX).optional(),
  seo: seoSchema.optional(),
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
  content: string;
  image: string;
  isPublished: boolean;
  seoTitle: string;
  seoDescription: string;
  seo?: SeoDto;
  faqItems?: FaqItemDto[];
  reviewSummary?: ReviewSummaryDto;
  author: string;
  createdAt: string;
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
  gtmId?: string;
  ga4MeasurementId?: string;
  gscVerification?: string;
  bingVerification?: string;
  updatedAt?: string;
}

export interface DashboardStatsDto {
  totalServices: number;
  totalBlogs: number;
  totalInquiries: number;
  pendingInquiries: number;
  completedBookings?: number;
  monthlyBookingsChart?: Array<{ month: string; count: number }>;
  systemStatus: string;
}
