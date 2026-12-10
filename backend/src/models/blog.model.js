const mongoose = require('mongoose');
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
    isPublished: { type: Boolean, default: true },
    seo: {
      type: seoSchema,
      default: () => ({}),
    },
    seoTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
    seoDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
    faqItems: [faqItemSchema],
    reviewSummary: reviewSummarySchema,
    author: { type: String, default: 'ServiceDunia Team', trim: true },
  },
  { timestamps: true },
);

blogSchema.pre('validate', function (next) {
  const title = (this.title || '').trim();
  const excerpt = (this.excerpt || this.content || title || '').trim();

  normalizeSeoFields(this, {
    titleFallback: title,
    descriptionFallback: excerpt,
    canonicalPath: this.slug ? `/blog/${this.slug}` : '',
    ogImageFallback: this.image || '',
    syncLegacy: true,
  });

  if (this.isPublished && (!this.seo.metaTitle || !this.seo.metaDescription)) {
    return next(new Error('Published blogs must include metaTitle and metaDescription'));
  }

  return next();
});

blogSchema.index({ slug: 1, isPublished: 1 });
blogSchema.index({ isPublished: 1, createdAt: -1 });

module.exports = mongoose.model('Blog', blogSchema);
