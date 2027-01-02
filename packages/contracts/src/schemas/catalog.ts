import { z } from 'zod';
import {
  CONTENT_STATUS,
  DEVICE_TYPES,
  SEO_LIMITS,
  type ContentStatus,
  type DeviceType,
} from '../enums.js';
import {
  faqItemSchema,
  galleryListSchema,
  locationSchema,
  objectIdSchema,
  reviewSummarySchema,
  seoSchema,
} from './common.js';

const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES) as [DeviceType, ...DeviceType[]];
const CONTENT_STATUS_ENUM = z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]);

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(30).optional(),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).max(12).optional(),
  images: galleryListSchema.optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  navVisible: z.boolean().optional(),
  seo: seoSchema.optional(),
  status: CONTENT_STATUS_ENUM.optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const categoryDtoSchema = z.object({
  _id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().default(''),
  icon: z.string().default(''),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).optional(),
  images: galleryListSchema.optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  navVisible: z.boolean().optional(),
  status: CONTENT_STATUS_ENUM,
  isActive: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  seo: seoSchema.optional(),
  faqItems: z.array(faqItemSchema).optional(),
  reviewSummary: reviewSummarySchema,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type CategoryDto = z.infer<typeof categoryDtoSchema>;

export const serviceBrandSummaryDtoSchema = z.object({
  _id: z.string(),
  name: z.string(),
  slug: z.string(),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).optional(),
  parentBrandSlug: z.string().optional(),
  aliases: z.array(z.string()).optional(),
  publicStatus: CONTENT_STATUS_ENUM.optional(),
});

export type ServiceBrandSummaryDto = z.infer<typeof serviceBrandSummaryDtoSchema>;

export const serviceTechnicalGuideSchema = z.object({
  possibleCauses: z.array(z.string().trim().min(1).max(220)).max(8).default([]),
  diagnosisOptions: z.array(z.string().trim().min(1).max(220)).max(8).default([]),
  repairVsReplace: z.string().trim().max(400).default(''),
  costAndWarranty: z.string().trim().max(400).optional(),
  limitations: z.array(z.string().trim().min(1).max(260)).max(8).default([]),
});

export type ServiceTechnicalGuideDto = z.infer<typeof serviceTechnicalGuideSchema>;

const servicePayloadSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  category: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  seoTitle: z.string().trim().max(SEO_LIMITS.TITLE_MAX, `seoTitle must be ${SEO_LIMITS.TITLE_MAX} characters or fewer`).optional(),
  seoDescription: z.string().trim().max(SEO_LIMITS.DESCRIPTION_MAX, `seoDescription must be ${SEO_LIMITS.DESCRIPTION_MAX} characters or fewer`).optional(),
  seo: seoSchema.optional(),
  location: locationSchema,
  faqItems: z.array(faqItemSchema).optional(),
  reviewSummary: reviewSummarySchema,
  price: z.string().optional(),
  image: z
    .object({
      public_id: z.string().min(1, 'Image public_id is required'),
      secure_url: z.string().url('Invalid image URL'),
    })
    .optional(),
  images: galleryListSchema.optional(),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).max(12).optional(),
  supportedBrands: z.array(objectIdSchema).max(40).optional(),
  supportedModelFamilies: z.array(z.string().trim().min(1).max(60)).max(60).optional(),
  symptomKeys: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  technicalGuide: serviceTechnicalGuideSchema.optional(),
  isSpecialist: z.boolean().optional(),
  navVisible: z.boolean().optional(),
  status: CONTENT_STATUS_ENUM.optional(),
  isPopular: z.boolean().optional(),
});

export const createServiceSchema = servicePayloadSchema.refine(
  (data) => !!(data.category || data.categoryId),
  { message: 'Either category or categoryId is required', path: ['category'] },
);

export const updateServiceSchema = servicePayloadSchema.partial();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

const populatedServiceCategorySchema = z.object({
  _id: z.string(),
  name: z.string(),
  slug: z.string(),
  status: CONTENT_STATUS_ENUM,
  icon: z.string().optional(),
});

export const serviceDtoSchema = z.object({
  _id: z.string(),
  title: z.string(),
  slug: z.string(),
  category: z.union([populatedServiceCategorySchema, z.string()]),
  shortDescription: z.string().default(''),
  description: z.string().default(''),
  image: z.object({ public_id: z.string(), secure_url: z.string() }).optional(),
  images: galleryListSchema.optional(),
  price: z.string().default(''),
  isPopular: z.boolean().default(false),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).optional(),
  supportedBrands: z.array(z.union([serviceBrandSummaryDtoSchema, z.string()])).optional(),
  supportedModelFamilies: z.array(z.string()).optional(),
  symptomKeys: z.array(z.string()).optional(),
  technicalGuide: serviceTechnicalGuideSchema.optional(),
  isSpecialist: z.boolean().optional(),
  navVisible: z.boolean().optional(),
  status: CONTENT_STATUS_ENUM,
  isActive: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  seoTitle: z.string().default(''),
  seoDescription: z.string().default(''),
  seo: seoSchema.optional(),
  location: locationSchema,
  faqItems: z.array(faqItemSchema).optional(),
  reviewSummary: reviewSummarySchema,
  createdAt: z.string(),
  updatedAt: z.string().optional(),
});

export type ServiceDto = z.infer<typeof serviceDtoSchema>;
