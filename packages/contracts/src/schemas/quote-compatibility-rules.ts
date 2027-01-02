import { z } from 'zod';
import { CONTENT_STATUS } from '../enums.js';
import { objectIdSchema } from './common.js';
import { quoteSlugSchema } from './quote-catalogue.js';

export const QUOTE_RULE_TYPES = ['recommend_accessory', 'compatibility_check', 'capacity_check'] as const;
export const QUOTE_RULE_OPERATORS = ['eq', 'neq', 'in', 'not_in', 'gte', 'lte', 'exists'] as const;
export const QUOTE_RULE_QUANTITY_MODES = ['fixed', 'per_source_unit', 'per_capacity_step'] as const;
export const QUOTE_RULE_REQUIREMENTS = ['essential', 'optional', 'warning'] as const;

const RULE_STATUS_ENUM = z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED]);

export const quoteRuleConditionSchema = z
  .object({
    attributeSlug: quoteSlugSchema,
    operator: z.enum(QUOTE_RULE_OPERATORS),
    value: z.union([z.string().trim().min(1).max(120), z.number().finite(), z.boolean(), z.array(z.string().trim().min(1).max(80)).max(20)]).optional(),
  })
  .strict();

export const quoteCompatibilityRuleCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    slug: quoteSlugSchema,
    description: z.string().trim().max(500).optional(),
    ruleType: z.enum(QUOTE_RULE_TYPES),
    sourceCategorySlugs: z.array(quoteSlugSchema).max(20).default([]),
    targetCategorySlug: quoteSlugSchema,
    sourceConditions: z.array(quoteRuleConditionSchema).max(12).default([]),
    exclusionConditions: z.array(quoteRuleConditionSchema).max(12).default([]),
    targetConditions: z.array(quoteRuleConditionSchema).max(12).default([]),
    capacityAttributeSlug: quoteSlugSchema.optional(),
    compareAttributeSlug: quoteSlugSchema.optional(),
    compareTargetAttributeSlug: quoteSlugSchema.optional(),
    compareOperator: z.enum(['lte', 'gte', 'eq']).optional(),
    quantityMode: z.enum(QUOTE_RULE_QUANTITY_MODES).default('per_source_unit'),
    quantityRatio: z.number().min(0).max(100).default(1),
    quantityMin: z.number().int().min(1).max(1000).default(1),
    requirement: z.enum(QUOTE_RULE_REQUIREMENTS).default('optional'),
    priority: z.number().int().min(0).max(1000).default(100),
    customerTitle: z.string().trim().min(1).max(140),
    customerMessage: z.string().trim().min(1).max(500),
    status: RULE_STATUS_ENUM.optional(),
  })
  .strict();

export const quoteCompatibilityRuleUpdateSchema = quoteCompatibilityRuleCreateSchema.partial();

export const quoteCompatibilityRuleDtoSchema = z
  .object({
    id: objectIdSchema,
    name: z.string(),
    slug: z.string(),
    description: z.string().optional(),
    ruleType: z.enum(QUOTE_RULE_TYPES),
    sourceCategorySlugs: z.array(z.string()),
    targetCategorySlug: z.string(),
    sourceConditions: z.array(quoteRuleConditionSchema),
    exclusionConditions: z.array(quoteRuleConditionSchema),
    targetConditions: z.array(quoteRuleConditionSchema),
    capacityAttributeSlug: z.string().optional(),
    compareAttributeSlug: z.string().optional(),
    compareTargetAttributeSlug: z.string().optional(),
    compareOperator: z.enum(['lte', 'gte', 'eq']).optional(),
    quantityMode: z.enum(QUOTE_RULE_QUANTITY_MODES),
    quantityRatio: z.number(),
    quantityMin: z.number().int(),
    requirement: z.enum(QUOTE_RULE_REQUIREMENTS),
    priority: z.number().int(),
    customerTitle: z.string(),
    customerMessage: z.string(),
    status: RULE_STATUS_ENUM,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const quoteCompatibilityRuleListResponseSchema = z
  .object({
    items: z.array(quoteCompatibilityRuleDtoSchema),
    total: z.number().int().nonnegative(),
    rulesConfigured: z.boolean().optional(),
  })
  .strict();

export const quoteRuleListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    q: z.string().trim().max(100).optional(),
    status: z.enum([CONTENT_STATUS.DRAFT, CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED, 'all']).optional(),
  })
  .strict();

export type QuoteRuleCondition = z.infer<typeof quoteRuleConditionSchema>;
export type QuoteCompatibilityRuleCreate = z.infer<typeof quoteCompatibilityRuleCreateSchema>;
export type QuoteCompatibilityRuleUpdate = z.infer<typeof quoteCompatibilityRuleUpdateSchema>;
export type QuoteCompatibilityRuleDto = z.infer<typeof quoteCompatibilityRuleDtoSchema>;
export type QuoteCompatibilityRuleListResponse = z.infer<typeof quoteCompatibilityRuleListResponseSchema>;
