import { z } from 'zod';
import { MASTER_ATTRIBUTE_VALUE_TYPES } from '../quote-enums.js';
import { itemsListResponseSchema, objectIdSchema } from './common.js';
import {
  optionalBarcodeSchema,
  optionalGtinSchema,
  optionalMpnSchema,
  quoteSlugSchema,
} from './quote-catalogue.js';

export const masterAttributeValueTypeSchema = z.enum(MASTER_ATTRIBUTE_VALUE_TYPES);

interface GroupState {
  hasQuantifier: boolean;
  hasAlternation: boolean;
}

function isRepeatingQuantifier(ch: string | undefined): boolean {
  return ch === '+' || ch === '*' || ch === '{';
}

function hasUnsafeQuantifiedGroup(trimmed: string): boolean {
  let state: GroupState = { hasQuantifier: false, hasAlternation: false };
  const stack: GroupState[] = [];
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '\\') {
      i += 1;
      continue;
    }
    if (ch === '(') {
      stack.push(state);
      state = { hasQuantifier: false, hasAlternation: false };
    } else if (ch === ')') {
      const inner = state;
      state = stack.pop() ?? { hasQuantifier: false, hasAlternation: false };
      if ((inner.hasQuantifier || inner.hasAlternation) && isRepeatingQuantifier(trimmed[i + 1])) {
        return true;
      }
    } else if (ch === '|') {
      state.hasAlternation = true;
    } else if (isRepeatingQuantifier(ch)) {
      if ((ch === '+' || ch === '*') && isRepeatingQuantifier(trimmed[i + 1])) return true;
      state.hasQuantifier = true;
    }
  }
  return false;
}

/** Rejects syntactically invalid or ReDoS-prone regex patterns. */
export function isSafeValidationRegex(pattern: string): boolean {
  const trimmed = pattern.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (/\\[1-9]/.test(trimmed) || /\(\?[<=!]/.test(trimmed)) return false;
  if (hasUnsafeQuantifiedGroup(trimmed)) return false;
  try {
    new RegExp(trimmed);
    return true;
  } catch {
    return false;
  }
}

export const masterAttributeOptionSchema = z
  .object({
    value: z.string().trim().min(1).max(100),
    label: z.string().trim().min(1).max(100),
  })
  .strict();

export const masterConditionalRuleSchema = z
  .object({
    dependsOnAttributeSlug: quoteSlugSchema,
    operator: z.enum(['eq', 'neq', 'in']),
    value: z.union([z.string().max(100), z.array(z.string().max(100)).min(1).max(20)]),
  })
  .strict();

const masterAttributeBaseSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: quoteSlugSchema,
    valueType: masterAttributeValueTypeSchema.default('text'),
    unitId: objectIdSchema.nullable().optional(),
    allowMultiple: z.boolean().default(false),
    options: z.array(masterAttributeOptionSchema).max(100).default([]),
    conditionalRule: masterConditionalRuleSchema.nullable().optional(),
    minValue: z.number().finite().nullable().optional(),
    maxValue: z.number().finite().nullable().optional(),
    stepValue: z.number().positive().finite().nullable().optional(),
    validationRegex: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .refine(isSafeValidationRegex, {
        message: 'validationRegex must be a valid, ReDoS-safe regular expression',
      })
      .nullable()
      .optional(),
    displayGroup: z.string().trim().min(1).max(80).nullable().optional(),
    isSearchable: z.boolean().optional(),
    isFilterable: z.boolean().optional(),
    isDisplayable: z.boolean().optional(),
    schemaVersion: z.number().int().positive().optional(),
  })
  .strict();

function hasValidNumericBounds(data: { minValue?: number | null; maxValue?: number | null }) {
  return (
    data.minValue === undefined ||
    data.minValue === null ||
    data.maxValue === undefined ||
    data.maxValue === null ||
    data.minValue <= data.maxValue
  );
}

export const masterAttributeCreateSchema = masterAttributeBaseSchema.refine(hasValidNumericBounds, {
  message: 'minValue cannot exceed maxValue',
  path: ['maxValue'],
});

export const masterAttributeUpdateSchema = masterAttributeBaseSchema
  .partial()
  .refine(hasValidNumericBounds, {
    message: 'minValue cannot exceed maxValue',
    path: ['maxValue'],
  });

export const masterAttributeDisplayMetadataShape = {
  minValue: z.number().finite().nullable().optional(),
  maxValue: z.number().finite().nullable().optional(),
  stepValue: z.number().positive().finite().nullable().optional(),
  validationRegex: z.string().nullable().optional(),
  displayGroup: z.string().nullable().optional(),
  isSearchable: z.boolean().optional(),
  isFilterable: z.boolean().optional(),
  isDisplayable: z.boolean().optional(),
  schemaVersion: z.number().int().positive().optional(),
};

export const masterAttributeDtoSchema = z
  .object({
    id: objectIdSchema,
    name: z.string(),
    slug: z.string(),
    valueType: masterAttributeValueTypeSchema,
    unitId: objectIdSchema.nullable(),
    allowMultiple: z.boolean(),
    options: z.array(masterAttributeOptionSchema),
    conditionalRule: masterConditionalRuleSchema.nullable(),
    ...masterAttributeDisplayMetadataShape,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const masterUnitCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    symbol: z.string().trim().min(1).max(20),
    slug: quoteSlugSchema,
  })
  .strict();

export const masterUnitUpdateSchema = masterUnitCreateSchema.partial();

export const masterUnitDtoSchema = z
  .object({
    id: objectIdSchema,
    name: z.string(),
    symbol: z.string(),
    slug: z.string(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const masterModelCreateSchema = z
  .object({
    brandId: objectIdSchema.nullable().optional(),
    categoryId: objectIdSchema.nullable().optional(),
    name: z.string().trim().min(1).max(120),
    slug: quoteSlugSchema,
    modelNumber: z.string().trim().max(100).nullable().optional(),
    mpn: optionalMpnSchema,
    barcode: optionalBarcodeSchema,
    gtin: optionalGtinSchema,
  })
  .strict();

export const masterModelUpdateSchema = masterModelCreateSchema.partial();

export const masterModelDtoSchema = z
  .object({
    id: objectIdSchema,
    brandId: objectIdSchema.nullable(),
    categoryId: objectIdSchema.nullable(),
    name: z.string(),
    slug: z.string(),
    modelNumber: z.string().nullable(),
    mpn: optionalMpnSchema,
    barcode: optionalBarcodeSchema,
    gtin: optionalGtinSchema,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const categoryAttributeAssignSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            attributeId: objectIdSchema,
            isRequired: z.boolean().default(false),
            sortOrder: z.number().int().nonnegative().default(0),
          })
          .strict(),
      )
      .max(100)
      .refine((items) => new Set(items.map((i) => i.attributeId)).size === items.length, {
        message: 'Duplicate attributes are not allowed in category field assignments',
      }),
  })
  .strict();

export const categoryAttributeDtoSchema = z
  .object({
    attributeId: objectIdSchema,
    isRequired: z.boolean(),
    sortOrder: z.number().int(),
    attribute: masterAttributeDtoSchema,
  })
  .strict();

export const masterUnitListResponseSchema = itemsListResponseSchema(masterUnitDtoSchema);
export const masterModelListResponseSchema = itemsListResponseSchema(masterModelDtoSchema);
export const masterAttributeListResponseSchema = itemsListResponseSchema(masterAttributeDtoSchema);
export const categoryAttributeListResponseSchema = itemsListResponseSchema(categoryAttributeDtoSchema);

export type MasterAttributeOption = z.infer<typeof masterAttributeOptionSchema>;
export type MasterConditionalRule = z.infer<typeof masterConditionalRuleSchema>;
export type MasterAttributeDto = z.infer<typeof masterAttributeDtoSchema>;
export type MasterUnitDto = z.infer<typeof masterUnitDtoSchema>;
export type MasterModelDto = z.infer<typeof masterModelDtoSchema>;
export type CategoryAttributeAssignInput = z.infer<typeof categoryAttributeAssignSchema>;
export type CategoryAttributeDto = z.infer<typeof categoryAttributeDtoSchema>;
