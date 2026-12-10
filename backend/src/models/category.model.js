const mongoose = require('mongoose');
const {
  seoSchema,
  faqItemSchema,
  reviewSummarySchema,
  normalizeSeoFields,
} = require('./shared/seo.schema');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
    },
    icon: {
      type: String,
      trim: true,
    },
    seo: {
      type: seoSchema,
      default: () => ({}),
    },
    faqItems: [faqItemSchema],
    reviewSummary: reviewSummarySchema,
    isActive: {
      type: Boolean,
      default: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

categorySchema.pre('validate', function (next) {
  const name = (this.name || '').trim();
  const description = (this.description || `${name} services`).trim();

  normalizeSeoFields(this, {
    titleFallback: name,
    descriptionFallback: description,
    canonicalPath: this.slug ? `/services/${this.slug}` : '',
  });

  if (this.isActive && (!this.seo.metaTitle || !this.seo.metaDescription)) {
    return next(new Error('Active categories must include metaTitle and metaDescription'));
  }

  return next();
});

categorySchema.index({ slug: 1, isActive: 1 });
categorySchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('Category', categorySchema);
