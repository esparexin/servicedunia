import { z } from 'zod';
import { TEMPLATE_FIELD_SECTIONS } from '../quote-enums.js';
import { objectIdSchema } from './common.js';
import { quoteSlugSchema } from './quote-catalogue.js';
import {
  masterAttributeDtoSchema,
  masterAttributeOptionSchema,
  masterAttributeValueTypeSchema,
  masterConditionalRuleSchema,
} from './quote-master-data.js';

export const templateFieldSectionSchema = z.enum(TEMPLATE_FIELD_SECTIONS);

export const templateFieldInputSchema = z
  .object({
    attributeId: objectIdSchema,
    section: templateFieldSectionSchema.default('essential'),
    isRequired: z.boolean().default(false),
    sortOrder: z.number().int().nonnegative().default(0),
    defaultValue: z.unknown().nullable().optional(),
    labelOverride: z.string().trim().min(1).max(100).nullable().optional(),
    unitIdOverride: objectIdSchema.nullable().optional(),
    optionsOverride: z.array(masterAttributeOptionSchema).max(100).nullable().optional(),
    conditionalRuleOverride: masterConditionalRuleSchema.nullable().optional(),
    isVariantOption: z.boolean().default(false),
  })
  .strict();

export const templateFieldDtoSchema = z
  .object({
    id: z.string(),
    templateId: objectIdSchema,
    attributeId: objectIdSchema,
    section: templateFieldSectionSchema,
    isRequired: z.boolean(),
    sortOrder: z.number().int(),
    defaultValue: z.unknown().nullable(),
    labelOverride: z.string().nullable(),
    unitIdOverride: objectIdSchema.nullable(),
    optionsOverride: z.array(masterAttributeOptionSchema).nullable(),
    conditionalRuleOverride: masterConditionalRuleSchema.nullable(),
    isVariantOption: z.boolean(),
    attribute: masterAttributeDtoSchema,
  })
  .strict();

const templateFieldsArraySchema = z
  .array(templateFieldInputSchema)
  .max(100)
  .refine((items) => new Set(items.map((i) => i.attributeId)).size === items.length, {
    message: 'Duplicate attributes are not allowed in a form template',
  });

export const formTemplateCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    slug: quoteSlugSchema,
    description: z.string().trim().max(500).nullable().optional(),
    fields: templateFieldsArraySchema.default([]),
    categoryIds: z.array(objectIdSchema).max(50).default([]),
  })
  .strict();

export const formTemplateUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    slug: quoteSlugSchema.optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
    fields: templateFieldsArraySchema.optional(),
    categoryIds: z.array(objectIdSchema).max(50).optional(),
  })
  .strict();

export const formTemplateDuplicateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    slug: quoteSlugSchema.optional(),
    categoryIds: z.array(objectIdSchema).max(50).optional(),
  })
  .strict();

export const categoryTemplateAssignSchema = z
  .object({
    categoryIds: z
      .array(objectIdSchema)
      .max(50)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Duplicate category IDs are not allowed',
      }),
  })
  .strict();

export const formTemplateDtoSchema = z
  .object({
    id: objectIdSchema,
    name: z.string(),
    slug: z.string(),
    description: z.string().nullable(),
    isActive: z.boolean(),
    schemaVersion: z.number().int().positive().optional(),
    fields: z.array(templateFieldDtoSchema),
    assignedCategoryIds: z.array(objectIdSchema),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const formTemplateListResponseSchema = z
  .object({
    items: z.array(formTemplateDtoSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const resolvedProductFieldDtoSchema = z
  .object({
    attributeId: objectIdSchema,
    slug: z.string(),
    name: z.string(),
    valueType: masterAttributeValueTypeSchema,
    unitId: objectIdSchema.nullable(),
    unitSymbol: z.string().nullable(),
    options: z.array(masterAttributeOptionSchema),
    conditionalRule: masterConditionalRuleSchema.nullable(),
    isRequired: z.boolean(),
    section: templateFieldSectionSchema,
    sortOrder: z.number().int(),
    defaultValue: z.unknown().nullable(),
    isVariantOption: z.boolean(),
    source: z.enum(['template', 'category']),
    sourceTemplateId: objectIdSchema.nullable(),
    sourceCategoryId: objectIdSchema.nullable(),
    minValue: z.number().finite().nullable().optional(),
    maxValue: z.number().finite().nullable().optional(),
    stepValue: z.number().positive().finite().nullable().optional(),
    validationRegex: z.string().nullable().optional(),
    displayGroup: z.string().nullable().optional(),
    isSearchable: z.boolean().optional(),
    isFilterable: z.boolean().optional(),
    isDisplayable: z.boolean().optional(),
    schemaVersion: z.number().int().positive().optional(),
  })
  .strict();

export const appliedTemplateSummarySchema = z
  .object({
    id: objectIdSchema,
    name: z.string(),
    slug: z.string(),
    categoryId: objectIdSchema.nullable(),
  })
  .strict();

export const resolvedProductFormSchema = z
  .object({
    appliedTemplates: z.array(appliedTemplateSummarySchema),
    fields: z.array(resolvedProductFieldDtoSchema),
  })
  .strict();

export const productFormQuerySchema = z
  .object({
    categoryIds: z.union([z.string(), z.array(z.string())]).optional(),
    templateId: objectIdSchema.optional(),
  })
  .strict();

export type TemplateFieldDto = z.infer<typeof templateFieldDtoSchema>;
export type FormTemplateDto = z.infer<typeof formTemplateDtoSchema>;
export type ResolvedProductFieldDto = z.infer<typeof resolvedProductFieldDtoSchema>;
export type AppliedTemplateSummary = z.infer<typeof appliedTemplateSummarySchema>;
export type ResolvedProductForm = z.infer<typeof resolvedProductFormSchema>;
