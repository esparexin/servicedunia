const mongoose = require('mongoose');

const SEO_TITLE_MAX = 70;
const SEO_DESCRIPTION_MAX = 160;

const seoSchema = new mongoose.Schema(
    {
        metaTitle: {
            type: String,
            required: true,
            trim: true,
            maxlength: SEO_TITLE_MAX
        },
        metaDescription: {
            type: String,
            required: true,
            trim: true,
            maxlength: SEO_DESCRIPTION_MAX
        },
        keywords: [{ type: String, trim: true, lowercase: true }],
        canonicalUrl: {
            type: String,
            trim: true,
            validate: {
                validator: (value) => !value || value.startsWith('/') || /^https?:\/\//i.test(value),
                message: 'Canonical URL must be a relative path or absolute URL'
            }
        },
        ogTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
        ogDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
        ogImage: { type: String, trim: true }
    },
    { _id: false }
);

const faqItemSchema = new mongoose.Schema(
    {
        question: { type: String, trim: true },
        answer: { type: String, trim: true }
    },
    { _id: false }
);

const reviewSummarySchema = new mongoose.Schema(
    {
        ratingValue: { type: Number, min: 0, max: 5 },
        reviewCount: { type: Number, min: 0 }
    },
    { _id: false }
);

const blogSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
        content: { type: String, required: true, trim: true },
        excerpt: { type: String, trim: true },
        image: { type: String, trim: true }, // Storing path/url as string to match old frontend logic
        isPublished: { type: Boolean, default: true },
        seo: {
            type: seoSchema,
            default: () => ({})
        },
        // Legacy SEO fields kept for backward compatibility with existing API clients.
        seoTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
        seoDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
        faqItems: [faqItemSchema],
        reviewSummary: reviewSummarySchema,
        author: { type: String, default: 'ServiceDunia Team', trim: true }
    },
    {
        timestamps: true
    }
);

blogSchema.pre('validate', function (next) {
    if (!this.seo) this.seo = {};

    const title = (this.title || '').trim();
    const excerpt = (this.excerpt || this.content || title || '').trim();

    if (this.isModified('seoTitle') && this.seoTitle) this.seo.metaTitle = this.seoTitle;
    if (this.isModified('seoDescription') && this.seoDescription) this.seo.metaDescription = this.seoDescription;

    if (!this.seo.metaTitle && this.seoTitle) this.seo.metaTitle = this.seoTitle;
    if (!this.seo.metaDescription && this.seoDescription) this.seo.metaDescription = this.seoDescription;

    if (!this.seo.metaTitle && title) this.seo.metaTitle = title;
    if (!this.seo.metaDescription && excerpt) this.seo.metaDescription = excerpt;

    this.seo.metaTitle = (this.seo.metaTitle || '').trim().slice(0, SEO_TITLE_MAX);
    this.seo.metaDescription = (this.seo.metaDescription || '').trim().slice(0, SEO_DESCRIPTION_MAX);

    if ((!this.seo.canonicalUrl || this.isModified('slug')) && this.slug) {
        this.seo.canonicalUrl = `/blog/${this.slug}`;
    }
    if (!this.seo.ogTitle) this.seo.ogTitle = this.seo.metaTitle;
    if (!this.seo.ogDescription) this.seo.ogDescription = this.seo.metaDescription;
    if (!this.seo.ogImage && this.image) this.seo.ogImage = this.image;

    if (Array.isArray(this.seo.keywords)) {
        this.seo.keywords = [...new Set(this.seo.keywords.map((keyword) => (keyword || '').trim().toLowerCase()).filter(Boolean))];
    }

    this.seoTitle = this.seo.metaTitle;
    this.seoDescription = this.seo.metaDescription;

    if (this.isPublished && (!this.seo.metaTitle || !this.seo.metaDescription)) {
        return next(new Error('Published blogs must include metaTitle and metaDescription'));
    }

    return next();
});

blogSchema.index({ slug: 1, isPublished: 1 });
blogSchema.index({ isPublished: 1, createdAt: -1 });

module.exports = mongoose.model('Blog', blogSchema);
