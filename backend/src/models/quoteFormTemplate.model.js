const mongoose = require('mongoose');
const { TEMPLATE_FIELD_SECTIONS } = require('../constants');

const templateFieldSchema = new mongoose.Schema(
  {
    attributeId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterAttribute', required: true },
    section: { type: String, enum: TEMPLATE_FIELD_SECTIONS, default: 'essential' },
    isRequired: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0, min: 0 },
    defaultValue: { type: mongoose.Schema.Types.Mixed, default: null },
    labelOverride: { type: String, default: null, trim: true },
    unitIdOverride: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterUnit', default: null },
    optionsOverride: { type: mongoose.Schema.Types.Mixed, default: null },
    conditionalRuleOverride: { type: mongoose.Schema.Types.Mixed, default: null },
    isVariantOption: { type: Boolean, default: false },
  },
  { _id: true },
);

const quoteFormTemplateSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: null, trim: true },
    isActive: { type: Boolean, default: true },
    schemaVersion: { type: Number, default: 1, min: 1 },
    fields: { type: [templateFieldSchema], default: [] },
    assignedCategoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'QuoteCategory' }],
  },
  { timestamps: true },
);

quoteFormTemplateSchema.index({ assignedCategoryIds: 1 });
quoteFormTemplateSchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('QuoteFormTemplate', quoteFormTemplateSchema);
