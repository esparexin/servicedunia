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
  locationSchema,
  objectIdSchema,
  reviewSummarySchema,
  seoSchema,
  type FaqItemDto,
  type LocationDto,
  type ReviewSummaryDto,
  type SeoDto,
} from './common.js';

const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES) as [DeviceType, ...DeviceType[]];

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(30).optional(),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).max(12).optional(),
  navVisible: z.boolean().optional(),
  seo: seoSchema.optional(),
  status: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export interface CategoryDto {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  deviceTypes?: DeviceType[];
  navVisible?: boolean;
  status: ContentStatus;
  isActive?: boolean;
  isArchived?: boolean;
  seo?: SeoDto;
  faqItems?: FaqItemDto[];
  reviewSummary?: ReviewSummaryDto;
}

export interface ServiceBrandSummaryDto {
  _id: string;
  name: string;
  slug: string;
  deviceTypes?: DeviceType[];
  parentBrandSlug?: string;
  aliases?: string[];
  publicStatus?: ContentStatus;
}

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
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).max(12).optional(),
  supportedBrands: z.array(objectIdSchema).max(40).optional(),
  supportedModelFamilies: z.array(z.string().trim().min(1).max(60)).max(60).optional(),
  symptomKeys: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  isSpecialist: z.boolean().optional(),
  navVisible: z.boolean().optional(),
  status: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]).optional(),
  isPopular: z.boolean().optional(),
});

export const createServiceSchema = servicePayloadSchema.refine(
  (data) => !!(data.category || data.categoryId),
  { message: 'Either category or categoryId is required', path: ['category'] },
);

export const updateServiceSchema = servicePayloadSchema.partial();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

export interface ServiceDto {
  _id: string;
  title: string;
  slug: string;
  category: Pick<CategoryDto, '_id' | 'name' | 'slug' | 'status'> & { icon?: string } | string;
  shortDescription: string;
  description: string;
  image: { public_id: string; secure_url: string };
  price: string;
  isPopular: boolean;
  deviceTypes?: DeviceType[];
  supportedBrands?: Array<ServiceBrandSummaryDto | string>;
  supportedModelFamilies?: string[];
  symptomKeys?: string[];
  isSpecialist?: boolean;
  navVisible?: boolean;
  status: ContentStatus;
  isActive?: boolean;
  isArchived?: boolean;
  seoTitle: string;
  seoDescription: string;
  seo?: SeoDto;
  location?: LocationDto;
  faqItems?: FaqItemDto[];
  reviewSummary?: ReviewSummaryDto;
  createdAt: string;
}
