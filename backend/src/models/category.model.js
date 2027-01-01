const mongoose = require('mongoose');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../constants');
const { NAV_VISIBLE_FIELD, SLUG_LOCKED_FIELD, STATUS_FIELD, attachSlugLock, attachStatusVirtuals } = require('./shared/publication.schema');
const {
  seoSchema,
  faqItemSchema,
  reviewSummarySchema,
  normalizeSeoFields,
} = require('./shared/seo.schema');
const { galleryImageSchema } = require('./shared/gallery.schema');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, trim: true },
    icon: { type: String, trim: true },
    deviceTypes: { type: [{ type: String, enum: Object.values(DEVICE_TYPES) }], default: [] },
    images: { type: [galleryImageSchema], default: [] },
    sortOrder: { type: Number, min: 0, max: 10000 },
    seo: { type: seoSchema, default: () => ({}) },
    faqItems: [faqItemSchema],
    reviewSummary: reviewSummarySchema,
    navVisible: { ...NAV_VISIBLE_FIELD },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
  },
  { timestamps: true },
);

attachStatusVirtuals(categorySchema);
attachSlugLock(categorySchema);

categorySchema.pre('validate', function (next) {
  const name = (this.name || '').trim();
  const description = (this.description || `${name} services`).trim();

  normalizeSeoFields(this, {
    titleFallback: name,
    descriptionFallback: description,
    canonicalPath: this.slug ? `/services/${this.slug}` : '',
  });

  if (this.status === CONTENT_STATUS.PUBLISHED && (!this.seo.metaTitle || !this.seo.metaDescription)) {
    return next(new Error('Published categories must include metaTitle and metaDescription'));
  }

  return next();
});

categorySchema.index({ slug: 1, status: 1 });
categorySchema.index({ status: 1, sortOrder: 1, name: 1 });

module.exports = mongoose.model('Category', categorySchema);
