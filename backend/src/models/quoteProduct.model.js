const mongoose = require('mongoose');
const {
  PRICING_DISCOUNT_TYPES,
  QUOTE_IMAGE_RIGHTS_STATUS,
  QUOTE_PRODUCT_RELATIONSHIP_TYPES,
  QUOTE_PRODUCT_ROLE,
} = require('../constants');
const {
  SLUG_LOCKED_FIELD,
  STATUS_FIELD,
  VERIFICATION_SOURCE_SUBSCHEMA,
  attachSlugLock,
  attachStatusVirtuals,
} = require('./shared/publication.schema');
const { attachSoftDelete } = require('./shared/softDelete.schema');

const DISCOUNT_VALUES = Object.values(PRICING_DISCOUNT_TYPES);

const quoteVariantSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true },
    sku: { type: String, default: null, trim: true },
    model: { type: String, default: null, trim: true },
    mpn: { type: String, trim: true },
    barcode: { type: String, trim: true },
    gtin: { type: String, trim: true },
    options: { type: mongoose.Schema.Types.Mixed, default: {} },
    mrpPaise: { type: Number, default: null, min: 0 },
    offerPricePaise: { type: Number, default: null, min: 0 },
    discountType: { type: String, enum: [...DISCOUNT_VALUES, null], default: null },
    discountValue: { type: Number, default: null, min: 0 },
  },
  { timestamps: true },
);

const quoteImageSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    public_id: { type: String, default: '', trim: true },
    url: { type: String, required: true, trim: true },
    altText: { type: String, default: '', trim: true },
    sortOrder: { type: Number, default: 0, min: 0 },
    isPrimary: { type: Boolean, default: false },
    rightsStatus: { type: String, enum: QUOTE_IMAGE_RIGHTS_STATUS, default: 'manual_upload' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const quoteRelationshipSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true },
    targetProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteProduct', required: true },
    relationshipType: { type: String, enum: QUOTE_PRODUCT_RELATIONSHIP_TYPES, required: true },
    confirmedByAdmin: { type: Boolean, default: true },
    notes: { type: String, default: null, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const quoteProductSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'DeviceBrand', index: true },
    categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'QuoteCategory' }],
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteFormTemplate' },
    modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterModel' },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterUnit' },
    compatibleModelIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterModel' }],
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    productRole: { type: String, enum: Object.values(QUOTE_PRODUCT_ROLE), default: QUOTE_PRODUCT_ROLE.MAIN_PRODUCT },
    model: { type: String, trim: true },
    mpn: { type: String, trim: true },
    barcode: { type: String, trim: true },
    gtin: { type: String, trim: true },
    description: { type: String, trim: true },
    features: { type: [String], default: [] },
    verificationSources: { type: [VERIFICATION_SOURCE_SUBSCHEMA], default: [] },
    lastVerifiedAt: { type: String, trim: true, maxlength: 40 },
    unit: { type: String, default: 'piece', trim: true },
    specifications: { type: mongoose.Schema.Types.Mixed, default: {} },
    specReviewRequired: { type: Boolean, default: false },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
    mrpPaise: { type: Number, default: 0, min: 0 },
    offerPricePaise: { type: Number, default: 0, min: 0 },
    discountType: { type: String, enum: DISCOUNT_VALUES, default: PRICING_DISCOUNT_TYPES.NONE },
    discountValue: { type: Number, default: 0, min: 0 },
    variants: { type: [quoteVariantSchema], default: [] },
    images: { type: [quoteImageSchema], default: [] },
    relationships: { type: [quoteRelationshipSchema], default: [] },
    isDeleted: { type: Boolean, default: false, select: false },
    deletedAt: { type: Date, select: false },
  },
  { timestamps: true },
);

attachStatusVirtuals(quoteProductSchema);
attachSlugLock(quoteProductSchema);

quoteProductSchema.pre('validate', function (next) {
  if (this.mrpPaise > 0 && this.offerPricePaise > this.mrpPaise) {
    return next(new Error('Base offer price cannot exceed base MRP'));
  }
  for (const variant of this.variants || []) {
    if (
      typeof variant.mrpPaise === 'number' &&
      typeof variant.offerPricePaise === 'number' &&
      variant.mrpPaise > 0 &&
      variant.offerPricePaise > variant.mrpPaise
    ) {
      return next(new Error('Variant offer price cannot exceed variant MRP'));
    }
  }
  return next();
});

attachSoftDelete(quoteProductSchema);

quoteProductSchema.index({ status: 1, name: 1 });
quoteProductSchema.index({ categoryIds: 1, status: 1 });
quoteProductSchema.index({ name: 'text', model: 'text', mpn: 'text' });
quoteProductSchema.index(
  { 'variants.sku': 1 },
  { unique: true, partialFilterExpression: { 'variants.sku': { $type: 'string' }, isDeleted: false } },
);
quoteProductSchema.index(
  { brandId: 1, mpn: 1 },
  { unique: true, partialFilterExpression: { brandId: { $type: 'objectId' }, mpn: { $type: 'string' }, isDeleted: false } },
);

module.exports = mongoose.model('QuoteProduct', quoteProductSchema);
