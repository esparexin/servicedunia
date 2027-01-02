import { z } from 'zod';
import { CONTENT_STATUS, DEVICE_TYPES, type DeviceType } from '../enums.js';
import {
  HARDWARE_ARCHITECTURES,
  UPGRADE_COMPATIBILITY,
  type HardwareArchitecture,
  type UpgradeCompatibility,
} from '../knowledge.js';
import { objectIdSchema, verificationSourceSchema } from './common.js';

const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES) as [DeviceType, ...DeviceType[]];
const CONTENT_STATUS_ENUM = z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]);
const ARCHITECTURE_VALUES = Object.values(HARDWARE_ARCHITECTURES) as [
  HardwareArchitecture,
  ...HardwareArchitecture[],
];
const UPGRADE_VALUES = Object.values(UPGRADE_COMPATIBILITY) as [
  UpgradeCompatibility,
  ...UpgradeCompatibility[],
];

const deviceModelUpdateShape = {
  brand: objectIdSchema.optional(),
  modelFamily: z.string().trim().min(1, 'Model family is required').max(60).optional(),
  modelName: z.string().trim().min(1, 'Model name is required').max(120).optional(),
  slug: z.string().trim().min(1).max(160).optional(),
  deviceType: z.enum(DEVICE_TYPE_VALUES).optional(),
  generation: z.string().trim().max(80).optional(),
  releaseYear: z.number().int().min(1995).max(2035).optional(),
  architecture: z.enum(ARCHITECTURE_VALUES).optional(),
  modelIdentifiers: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  hardwareSummary: z.string().trim().max(300).optional(),
  ramCompatibility: z.enum(UPGRADE_VALUES).optional(),
  storageCompatibility: z.enum(UPGRADE_VALUES).optional(),
  compatibilityNote: z.string().trim().max(300).optional(),
  commonSymptomKeys: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  relatedServiceSlugs: z.array(z.string().trim().min(1).max(120)).max(12).optional(),
  verificationSources: z.array(verificationSourceSchema).max(6).optional(),
  lastVerifiedAt: z.string().trim().max(40).optional(),
  status: CONTENT_STATUS_ENUM.optional(),
};

export const createDeviceModelSchema = z.object({
  brand: objectIdSchema,
  modelFamily: z.string().trim().min(1, 'Model family is required').max(60),
  modelName: z.string().trim().min(1, 'Model name is required').max(120),
  slug: z.string().trim().min(1).max(160).optional(),
  deviceType: z.enum(DEVICE_TYPE_VALUES),
  generation: z.string().trim().max(80).default(''),
  releaseYear: z.number().int().min(1995).max(2035).optional(),
  architecture: z.enum(ARCHITECTURE_VALUES).default(HARDWARE_ARCHITECTURES.UNKNOWN),
  modelIdentifiers: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  hardwareSummary: z.string().trim().max(300).default(''),
  ramCompatibility: z.enum(UPGRADE_VALUES).default(UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE),
  storageCompatibility: z.enum(UPGRADE_VALUES).default(UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE),
  compatibilityNote: z.string().trim().max(300).default(''),
  commonSymptomKeys: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  relatedServiceSlugs: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  verificationSources: z.array(verificationSourceSchema).max(6).default([]),
  lastVerifiedAt: z.string().trim().max(40).optional(),
  status: CONTENT_STATUS_ENUM.default(CONTENT_STATUS.DRAFT),
});

// Explicit optional-only schema prevents Zod .default() from overwriting omitted fields on partial updates.
export const updateDeviceModelSchema = z.object(deviceModelUpdateShape);

export type CreateDeviceModelInput = z.infer<typeof createDeviceModelSchema>;
export type UpdateDeviceModelInput = z.infer<typeof updateDeviceModelSchema>;

const populatedModelBrandSchema = z.object({
  _id: z.string(),
  name: z.string(),
  slug: z.string(),
  publicStatus: CONTENT_STATUS_ENUM.optional(),
});

export const deviceModelDtoSchema = z.object({
  _id: z.string(),
  brand: z.union([z.string(), populatedModelBrandSchema]),
  modelFamily: z.string(),
  modelName: z.string(),
  slug: z.string(),
  deviceType: z.enum(DEVICE_TYPE_VALUES),
  generation: z.string().default(''),
  releaseYear: z.number().int().optional(),
  architecture: z.enum(ARCHITECTURE_VALUES).default(HARDWARE_ARCHITECTURES.UNKNOWN),
  modelIdentifiers: z.array(z.string()).default([]),
  hardwareSummary: z.string().default(''),
  ramCompatibility: z.enum(UPGRADE_VALUES).default(UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE),
  storageCompatibility: z.enum(UPGRADE_VALUES).default(UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE),
  compatibilityNote: z.string().default(''),
  commonSymptomKeys: z.array(z.string()).default([]),
  relatedServiceSlugs: z.array(z.string()).default([]),
  verificationSources: z.array(verificationSourceSchema).default([]),
  lastVerifiedAt: z.string().optional(),
  status: CONTENT_STATUS_ENUM,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type DeviceModelDto = z.infer<typeof deviceModelDtoSchema>;
