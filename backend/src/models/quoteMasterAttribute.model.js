const mongoose = require('mongoose');
const { MASTER_ATTRIBUTE_VALUE_TYPES } = require('../constants');

const optionSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const conditionalRuleSchema = new mongoose.Schema(
  {
    dependsOnAttributeSlug: { type: String, required: true, trim: true, lowercase: true },
    operator: { type: String, enum: ['eq', 'neq', 'in'], required: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false },
);

const quoteMasterAttributeSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    valueType: { type: String, enum: MASTER_ATTRIBUTE_VALUE_TYPES, default: 'text' },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterUnit', default: null },
    allowMultiple: { type: Boolean, default: false },
    options: { type: [optionSchema], default: [] },
    conditionalRule: { type: conditionalRuleSchema, default: null },
    minValue: { type: Number, default: null },
    maxValue: { type: Number, default: null },
    stepValue: { type: Number, default: null },
    validationRegex: { type: String, default: null, trim: true },
    displayGroup: { type: String, default: null, trim: true },
    isSearchable: { type: Boolean, default: true },
    isFilterable: { type: Boolean, default: true },
    isDisplayable: { type: Boolean, default: true },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true },
);

quoteMasterAttributeSchema.pre('validate', function (next) {
  if (
    typeof this.minValue === 'number' &&
    typeof this.maxValue === 'number' &&
    this.minValue > this.maxValue
  ) {
    return next(new Error('minValue cannot exceed maxValue'));
  }
  return next();
});

module.exports = mongoose.model('QuoteMasterAttribute', quoteMasterAttributeSchema);
