import { z } from 'zod';
import { CONTENT_STATUS } from '../enums.js';
import {
  isTrustedGoogleMapsEmbedUrl,
  isValidGoogleMapsLink,
  isVerifiedServiceDuniaEmbedUrl,
  isVerifiedServiceDuniaMapsUrl,
  isVerifiedServiceDuniaProfileUrl,
} from '../maps.js';
import { galleryListSchema, heroGalleryListSchema } from './common.js';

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

export const siteSettingsDtoSchema = z.object({
  headerLogo: z.string().optional(),
  footerLogo: z.string().optional(),
  favicon: z.string().optional(),
  brandName: z.string().optional(),
  phoneDisplay: z.string().optional(),
  whatsappNumber: z.string().optional(),
  whatsappDiagnosisMessage: z.string().optional(),
  email: z.string().optional(),
  streetAddress: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  stateCode: z.string().optional(),
  postalCode: z.string().optional(),
  openingHoursLabel: z.string().optional(),
  googleMapsUrl: z.string().optional(),
  googleMapsEmbedUrl: z.string().optional(),
  googleBusinessProfileUrl: z.string().optional(),
  serviceAreas: z.array(serviceAreaSchema).optional(),
  heroGallery: heroGalleryListSchema.optional(),
  centerGallery: galleryListSchema.optional(),
  gtmId: z.string().optional(),
  ga4MeasurementId: z.string().optional(),
  gscVerification: z.string().optional(),
  bingVerification: z.string().optional(),
  quoteAutoIssue: z.boolean().optional(),
  quoteResponseTimeframe: z.string().optional(),
  quoteTerms: z.string().optional(),
  quoteGstin: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type SiteSettingsDto = z.infer<typeof siteSettingsDtoSchema>;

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
  googleMapsUrl: z
    .string()
    .trim()
    .max(1000)
    .refine(isValidGoogleMapsLink, 'Google Maps URL must be an HTTPS link on a trusted Google Maps domain.')
    .refine(
      isVerifiedServiceDuniaMapsUrl,
      'Google Maps Link must reference the verified ServiceDunia listing or Place ID.',
    )
    .optional(),
  googleMapsEmbedUrl: z
    .string()
    .trim()
    .max(1500)
    .refine(isTrustedGoogleMapsEmbedUrl, 'Google Maps Embed URL must use https://www.google.com/maps/embed or output=embed.')
    .refine(
      isVerifiedServiceDuniaEmbedUrl,
      'Google Maps Embed URL must embed the verified ServiceDunia business listing.',
    )
    .optional(),
  googleBusinessProfileUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isValidGoogleMapsLink, 'Google Business Profile URL must be an HTTPS link on a trusted Google domain.')
    .refine(
      isVerifiedServiceDuniaProfileUrl,
      'Google Business Profile URL must reference the verified ServiceDunia listing.',
    )
    .optional(),
  serviceAreas: z.array(serviceAreaSchema).max(50).optional(),
  heroGallery: heroGalleryListSchema.optional(),
  centerGallery: galleryListSchema.optional(),
  gtmId: z.string().trim().max(40).optional(),
  ga4MeasurementId: z.string().trim().max(40).optional(),
  gscVerification: z.string().trim().max(120).optional(),
  bingVerification: z.string().trim().max(120).optional(),
  quoteAutoIssue: z.boolean().optional(),
  quoteResponseTimeframe: z.string().trim().max(120).optional(),
  quoteTerms: z.string().trim().max(2000).optional(),
  quoteGstin: z.string().trim().max(30).optional(),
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

export const dashboardStatsDtoSchema = z.object({
  totalServices: z.number().int().nonnegative(),
  totalBlogs: z.number().int().nonnegative(),
  totalInquiries: z.number().int().nonnegative(),
  pendingInquiries: z.number().int().nonnegative(),
  completedBookings: z.number().int().nonnegative().optional(),
  monthlyBookingsChart: z.array(z.object({ month: z.string(), count: z.number().int().nonnegative() })).optional(),
  systemStatus: z.string(),
  totalCustomers: z.number().int().nonnegative().optional(),
  totalJobSheets: z.number().int().nonnegative().optional(),
  pendingApprovals: z.number().int().nonnegative().optional(),
  activeRepairs: z.number().int().nonnegative().optional(),
});
