const mongoose = require('mongoose');
const { CONTENT_STATUS, CONTENT_TYPES } = require('../constants');
const {
  SEO_TITLE_MAX,
  SEO_DESCRIPTION_MAX,
  seoSchema,
  faqItemSchema,
  reviewSummarySchema,
  normalizeSeoFields,
} = require('./shared/seo.schema');

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    content: { type: String, required: true, trim: true },
    excerpt: { type: String, trim: true },
    image: { type: String, trim: true },
    contentType: { type: String, enum: Object.values(CONTENT_TYPES), default: CONTENT_TYPES.BLOG },
    status: { type: String, enum: Object.values(CONTENT_STATUS), default: CONTENT_STATUS.PUBLISHED },
    isPublished: { type: Boolean, default: true },
    seo: { type: seoSchema, default: () => ({}) },
    seoTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
    seoDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
    faqItems: [faqItemSchema],
    tags: { type: [String], default: [] },
    reviewSummary: reviewSummarySchema,
    author: { type: String, default: 'ServiceDunia Team', trim: true },
  },
  { timestamps: true },
);

blogSchema.pre('validate', function (next) {
  if (this.status === CONTENT_STATUS.DRAFT || this.isPublished === false) {
    this.isPublished = false;
    this.status = CONTENT_STATUS.DRAFT;
  } else if (this.status === CONTENT_STATUS.ARCHIVED) {
    this.isPublished = true;
  } else {
    this.status = CONTENT_STATUS.PUBLISHED;
    this.isPublished = true;
  }

  const title = (this.title || '').trim();
  const excerpt = (this.excerpt || this.content || title || '').trim();
  this.tags = Array.from(new Set((this.tags || []).map((t) => String(t).trim()).filter(Boolean))).slice(0, 15);
  if (this.tags.length > 0 && (!this.seo?.keywords || this.seo.keywords.length === 0)) {
    this.seo = { ...(this.seo?.toObject ? this.seo.toObject() : this.seo || {}), keywords: this.tags };
  }

  normalizeSeoFields(this, {
    titleFallback: title,
    descriptionFallback: excerpt,
    canonicalPath: this.slug ? `/blog/${this.slug}` : '',
    ogImageFallback: this.image || '',
    syncLegacy: true,
  });

  if (this.isPublished && (!this.seo.metaTitle || !this.seo.metaDescription)) {
    return next(new Error('Published content must include metaTitle and metaDescription'));
  }

  return next();
});

blogSchema.index({ slug: 1, isPublished: 1, status: 1 });
blogSchema.index({ isPublished: 1, status: 1, contentType: 1, createdAt: -1 });
blogSchema.index({ tags: 1 });
blogSchema.index({ title: 'text', excerpt: 'text', content: 'text' });

module.exports = mongoose.model('Blog', blogSchema);
