const mongoose = require('mongoose');
const {
  QUOTE_RULE_OPERATORS,
  QUOTE_RULE_QUANTITY_MODES,
  QUOTE_RULE_REQUIREMENTS,
  QUOTE_RULE_TYPES,
} = require('@servicedunia/contracts');
const { SLUG_LOCKED_FIELD, STATUS_FIELD, attachSlugLock, attachStatusVirtuals } = require('./shared/publication.schema');

const ruleConditionSchema = new mongoose.Schema(
  {
    attributeSlug: { type: String, required: true, trim: true, lowercase: true },
    operator: { type: String, enum: QUOTE_RULE_OPERATORS, required: true },
    value: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false },
);

const quoteCompatibilityRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, trim: true },
    ruleType: { type: String, enum: QUOTE_RULE_TYPES, required: true },
    sourceCategorySlugs: { type: [String], default: [] },
    targetCategorySlug: { type: String, required: true, trim: true, lowercase: true },
    sourceConditions: { type: [ruleConditionSchema], default: [] },
    exclusionConditions: { type: [ruleConditionSchema], default: [] },
    targetConditions: { type: [ruleConditionSchema], default: [] },
    capacityAttributeSlug: { type: String, trim: true, lowercase: true },
    compareAttributeSlug: { type: String, trim: true, lowercase: true },
    compareTargetAttributeSlug: { type: String, trim: true, lowercase: true },
    compareOperator: { type: String, enum: ['lte', 'gte', 'eq'] },
    quantityMode: { type: String, enum: QUOTE_RULE_QUANTITY_MODES, default: 'per_source_unit' },
    quantityRatio: { type: Number, default: 1, min: 0, max: 100 },
    quantityMin: { type: Number, default: 1, min: 1, max: 1000 },
    requirement: { type: String, enum: QUOTE_RULE_REQUIREMENTS, default: 'optional' },
    priority: { type: Number, default: 100, min: 0, max: 1000 },
    customerTitle: { type: String, required: true, trim: true },
    customerMessage: { type: String, required: true, trim: true },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
  },
  { timestamps: true },
);

attachStatusVirtuals(quoteCompatibilityRuleSchema);
attachSlugLock(quoteCompatibilityRuleSchema);
quoteCompatibilityRuleSchema.index({ status: 1, priority: -1, name: 1 });

module.exports = mongoose.model('QuoteCompatibilityRule', quoteCompatibilityRuleSchema);
