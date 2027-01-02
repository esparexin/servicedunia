import { z } from 'zod';
import {
  CONTENT_STATUS,
  DEVICE_TYPES,
  FULFILLMENT_MODES,
  PAYMENT_METHODS,
  type ContentStatus,
  type DeviceType,
  type FulfillmentMode,
  type PaymentMethod,
} from '../enums.js';

const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES) as [DeviceType, ...DeviceType[]];
const FULFILLMENT_MODE_VALUES = Object.values(FULFILLMENT_MODES) as [
  FulfillmentMode,
  ...FulfillmentMode[],
];
const PAYMENT_METHOD_VALUES = Object.values(PAYMENT_METHODS) as [
  PaymentMethod,
  ...PaymentMethod[],
];

export const deviceBrandModelFamilySchema = z.object({
  name: z.string().trim().min(1, 'Model family name is required').max(60),
  deviceType: z.enum(DEVICE_TYPE_VALUES),
});

export type DeviceBrandModelFamilyDto = z.infer<typeof deviceBrandModelFamilySchema>;

export const brandRepairProfileSchema = z.object({
  commonIssues: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
  modelGuidance: z.string().trim().max(400).default(''),
});

export type BrandRepairProfileDto = z.infer<typeof brandRepairProfileSchema>;

export const createDeviceBrandSchema = z.object({
  name: z.string().trim().min(1, 'Brand name is required').max(80),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).min(1, 'Select at least one device type').max(12),
  modelFamilies: z.array(deviceBrandModelFamilySchema).max(40).default([]),
  parentBrandSlug: z.string().trim().toLowerCase().max(90).optional(),
  aliases: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  relationshipNote: z.string().trim().max(240).optional(),
  repairProfile: brandRepairProfileSchema.optional(),
  deskEnabled: z.boolean().default(true),
  publicStatus: z
    .enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED])
    .default(CONTENT_STATUS.DRAFT),
  sortOrder: z.number().int().min(0).max(10000).default(0),
});

// Explicit optional-only schema prevents Zod .default() from overwriting modelFamilies/publicStatus on partial edits.
export const updateDeviceBrandSchema = z.object({
  name: z.string().trim().min(1, 'Brand name is required').max(80).optional(),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).min(1, 'Select at least one device type').max(12).optional(),
  modelFamilies: z.array(deviceBrandModelFamilySchema).max(40).optional(),
  parentBrandSlug: z.string().trim().toLowerCase().max(90).optional(),
  aliases: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  relationshipNote: z.string().trim().max(240).optional(),
  repairProfile: brandRepairProfileSchema.optional(),
  deskEnabled: z.boolean().optional(),
  publicStatus: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]).optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const updateBrandPublicStatusSchema = z.object({
  publicStatus: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]),
});

export type CreateDeviceBrandInput = z.infer<typeof createDeviceBrandSchema>;
export type UpdateDeviceBrandInput = z.infer<typeof updateDeviceBrandSchema>;
export type UpdateBrandPublicStatusInput = z.infer<typeof updateBrandPublicStatusSchema>;

export const commonProblemPresetSchema = z.object({
  key: z.string().trim().min(1, 'Preset key is required').max(60),
  label: z.string().trim().min(1, 'Preset label is required').max(120),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).min(1).max(12),
});

export type CommonProblemPresetDto = z.infer<typeof commonProblemPresetSchema>;

export const updateDeskConfigSchema = z.object({
  enabledDeviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)).min(1).max(12).optional(),
  enabledFulfillmentModes: z.array(z.enum(FULFILLMENT_MODE_VALUES)).min(1).max(3).optional(),
  enabledPaymentMethods: z.array(z.enum(PAYMENT_METHOD_VALUES)).min(1).max(2).optional(),
  physicalConditionPresets: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
  receivedAccessoriesPresets: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
  commonProblemPresets: z.array(commonProblemPresetSchema).max(40).optional(),
  warrantyDurationPresets: z.array(z.number().int().min(1).max(3650)).min(1).max(12).optional(),
  defaultWarrantyDays: z.number().int().min(0).max(3650).optional(),
  nonGstNotice: z.string().trim().min(5).max(240).optional(),
});

export type UpdateDeskConfigInput = z.infer<typeof updateDeskConfigSchema>;

export interface DeviceBrandDto {
  _id: string;
  name: string;
  slug: string;
  deviceTypes: DeviceType[];
  modelFamilies?: DeviceBrandModelFamilyDto[];
  parentBrandSlug?: string;
  aliases?: string[];
  relationshipNote?: string;
  repairProfile?: BrandRepairProfileDto;
  deskEnabled: boolean;
  publicStatus: ContentStatus;
  sortOrder: number;
}

export interface DeskConfigDto {
  enabledDeviceTypes: DeviceType[];
  enabledFulfillmentModes: FulfillmentMode[];
  enabledPaymentMethods: PaymentMethod[];
  physicalConditionPresets: string[];
  receivedAccessoriesPresets: string[];
  commonProblemPresets?: CommonProblemPresetDto[];
  warrantyDurationPresets: number[];
  defaultWarrantyDays: number;
  nonGstNotice: string;
  updatedAt?: string;
}

export interface DeskBootstrapDto {
  config: DeskConfigDto;
  brands: DeviceBrandDto[];
  prefixes: {
    jobSheet: string;
    bill: string;
    receipt: string;
  };
  approvalRequestTtlHours: number;
  postClosureAccessDays: number;
  business: {
    brandName: string;
    phoneDisplay: string;
    email: string;
    city: string;
    district: string;
    serviceAreas?: Array<{ name: string; district: string; state: string; isPrimary?: boolean }>;
  };
}

const CONTENT_STATUS_ENUM = z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]);

export const deviceBrandDtoSchema = z.object({
  _id: z.string(),
  name: z.string(),
  slug: z.string(),
  deviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)),
  modelFamilies: z.array(deviceBrandModelFamilySchema).optional(),
  parentBrandSlug: z.string().optional(),
  aliases: z.array(z.string()).optional(),
  relationshipNote: z.string().optional(),
  deskEnabled: z.boolean(),
  publicStatus: CONTENT_STATUS_ENUM,
  sortOrder: z.number().int(),
});

export const deskBootstrapDtoSchema = z.object({
  config: z.object({
    enabledDeviceTypes: z.array(z.enum(DEVICE_TYPE_VALUES)),
    enabledFulfillmentModes: z.array(z.enum(FULFILLMENT_MODE_VALUES)),
    enabledPaymentMethods: z.array(z.enum(PAYMENT_METHOD_VALUES)),
    physicalConditionPresets: z.array(z.string()),
    receivedAccessoriesPresets: z.array(z.string()),
    commonProblemPresets: z.array(commonProblemPresetSchema).optional(),
    warrantyDurationPresets: z.array(z.number().int()),
    defaultWarrantyDays: z.number().int(),
    nonGstNotice: z.string(),
    updatedAt: z.string().optional(),
  }),
  brands: z.array(deviceBrandDtoSchema),
  prefixes: z.object({ jobSheet: z.string(), bill: z.string(), receipt: z.string() }),
  approvalRequestTtlHours: z.number().int(),
  postClosureAccessDays: z.number().int(),
  business: z.object({
    brandName: z.string(),
    phoneDisplay: z.string(),
    email: z.string(),
    city: z.string(),
    district: z.string(),
    serviceAreas: z
      .array(z.object({ name: z.string(), district: z.string(), state: z.string(), isPrimary: z.boolean().optional() }))
      .optional(),
  }),
});

export const sharedRepairOptionsDtoSchema = z.object({
  brands: z.array(deviceBrandDtoSchema),
  commonProblemPresets: z.array(commonProblemPresetSchema),
});

export type SharedRepairOptionsDto = z.infer<typeof sharedRepairOptionsDtoSchema>;
