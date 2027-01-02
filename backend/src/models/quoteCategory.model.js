const mongoose = require('mongoose');
const { SLUG_LOCKED_FIELD, STATUS_FIELD, attachSlugLock, attachStatusVirtuals } = require('./shared/publication.schema');
const { normalizeSeoFields, seoSchema } = require('./shared/seo.schema');

const categoryAttributeAssignmentSchema = new mongoose.Schema(
  {
    attributeId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterAttribute', required: true },
    isRequired: { type: Boolean, default: false },
    section: { type: String, enum: ['essential', 'additional'], default: 'essential' },
    sortOrder: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const quoteCategorySchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    name: { type: String, required: [true, 'Category name is required'], unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteCategory', default: null, index: true },
    description: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    imageAlt: { type: String, trim: true },
    seo: { type: seoSchema, default: () => ({}) },
    displayOrder: { type: Number, default: 0, min: 0, max: 10000 },
    inheritParentAttributes: { type: Boolean, default: true },
    specDefaults: { type: mongoose.Schema.Types.Mixed, default: undefined },
    attributes: { type: [categoryAttributeAssignmentSchema], default: [] },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
  },
  { timestamps: true },
);

attachStatusVirtuals(quoteCategorySchema);
attachSlugLock(quoteCategorySchema);

quoteCategorySchema.pre('validate', function (next) {
  if (this.parentId && this._id && String(this.parentId) === String(this._id)) {
    return next(new Error('Category cannot be its own parent'));
  }
  const name = (this.name || '').trim();
  const description = (this.description || `${name} hardware specifications and quotation catalogue`).trim();
  normalizeSeoFields(this, {
    titleFallback: name,
    descriptionFallback: description,
    canonicalPath: this.slug ? `/quote/category/${this.slug}` : '',
    ogImageFallback: this.imageUrl,
  });
  return next();
});

quoteCategorySchema.index({ status: 1, displayOrder: 1, name: 1 });

module.exports = mongoose.model('QuoteCategory', quoteCategorySchema);
