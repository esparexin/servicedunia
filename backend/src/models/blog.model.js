const mongoose = require('mongoose');
const {
  CONTENT_STATUS,
  CONTENT_TYPES,
  KNOWLEDGE_TOPICS,
  OS_PLATFORMS,
  SAFETY_SCOPES,
} = require('../constants');
const { NAV_VISIBLE_FIELD, SLUG_LOCKED_FIELD, STATUS_FIELD, attachSlugLock, attachStatusVirtuals } = require('./shared/publication.schema');
const {
  SEO_TITLE_MAX,
  SEO_DESCRIPTION_MAX,
  seoSchema,
  faqItemSchema,
  reviewSummarySchema,
  normalizeSeoFields,
} = require('./shared/seo.schema');
const { galleryImageSchema } = require('./shared/gallery.schema');

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    content: { type: String, required: true, trim: true },
    excerpt: { type: String, trim: true },
    quickAnswer: { type: String, trim: true, maxlength: 400 },
    image: { type: String, trim: true },
    imageAlt: { type: String, trim: true, maxlength: 180 },
    images: { type: [galleryImageSchema], default: [] },
    contentType: { type: String, enum: Object.values(CONTENT_TYPES), default: CONTENT_TYPES.BLOG },
    topic: { type: String, enum: Object.values(KNOWLEDGE_TOPICS), default: undefined },
    osPlatforms: { type: [{ type: String, enum: Object.values(OS_PLATFORMS) }], default: [] },
    safetyScope: { type: String, enum: Object.values(SAFETY_SCOPES), default: undefined },
    dataPreservationNotice: { type: String, trim: true, maxlength: 400 },
    navVisible: { ...NAV_VISIBLE_FIELD },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
    seo: { type: seoSchema, default: () => ({}) },
    seoTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
    seoDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
    faqItems: [faqItemSchema],
    tags: { type: [String], default: [] },
    relatedServiceSlugs: { type: [String], default: [] },
    relatedBrandSlugs: { type: [String], default: [] },
    relatedModelIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'DeviceModel' }],
    relatedBlogSlugs: { type: [String], default: [] },
    lastVerifiedAt: { type: String, trim: true, maxlength: 40 },
    reviewedBy: { type: String, trim: true, maxlength: 100 },
    verificationSources: {
      type: [{
        _id: false,
        label: { type: String, trim: true, maxlength: 120 },
        url: { type: String, trim: true, maxlength: 400 },
      }],
      default: [],
    },
    reviewSummary: reviewSummarySchema,
    author: { type: String, default: 'ServiceDunia Team', trim: true },
  },
  { timestamps: true },
);

attachStatusVirtuals(blogSchema);
attachSlugLock(blogSchema);

const cleanSlugList = (values = [], max = 25) =>
  Array.from(new Set((values || []).map((v) => String(v).trim().toLowerCase()).filter(Boolean))).slice(0, max);

blogSchema.pre('validate', function (next) {
  if (!Object.values(CONTENT_STATUS).includes(this.status)) {
    this.status = CONTENT_STATUS.DRAFT;
  }

  const title = (this.title || '').trim();
  const excerpt = (this.excerpt || this.quickAnswer || this.content || title || '').trim();
  this.tags = Array.from(new Set((this.tags || []).map((t) => String(t).trim()).filter(Boolean))).slice(0, 15);
  this.relatedServiceSlugs = cleanSlugList(this.relatedServiceSlugs, 8);
  this.relatedBrandSlugs = cleanSlugList(this.relatedBrandSlugs, 25);
  this.relatedBlogSlugs = cleanSlugList(this.relatedBlogSlugs, 8);
  if (this.tags.length > 0 && (!this.seo?.keywords || this.seo.keywords.length === 0)) {
    this.seo = { ...(this.seo?.toObject ? this.seo.toObject() : this.seo || {}), keywords: this.tags };
  }

  if (Array.isArray(this.images) && this.images.length > 0 && this.images[0]?.secure_url) {
    this.image = this.images[0].secure_url;
    this.imageAlt = this.images[0].alt;
  }

  normalizeSeoFields(this, {
    titleFallback: title,
    descriptionFallback: excerpt,
    canonicalPath: this.slug ? `/blog/${this.slug}` : '',
    ogImageFallback: this.images?.[0]?.secure_url || this.image || '',
    syncLegacy: true,
  });

  if (this.status === CONTENT_STATUS.PUBLISHED && (!this.seo.metaTitle || !this.seo.metaDescription)) {
    return next(new Error('Published content must include metaTitle and metaDescription'));
  }

  return next();
});

blogSchema.index({ slug: 1, status: 1 });
blogSchema.index({ status: 1, contentType: 1, createdAt: -1 });
blogSchema.index({ status: 1, topic: 1, createdAt: -1 });
blogSchema.index({ status: 1, relatedBrandSlugs: 1, createdAt: -1 });
blogSchema.index({ status: 1, osPlatforms: 1, createdAt: -1 });
blogSchema.index({ tags: 1 });
blogSchema.index({ title: 'text', excerpt: 'text', content: 'text' });

module.exports = mongoose.model('Blog', blogSchema);
