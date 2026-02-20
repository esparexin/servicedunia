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

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            unique: true,
            trim: true
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        description: {
            type: String,
            trim: true
        },
        icon: {
            type: String,
            trim: true // Emoji or icon name
        },
        seo: {
            type: seoSchema,
            default: () => ({})
        },
        faqItems: [faqItemSchema],
        reviewSummary: reviewSummarySchema,
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

categorySchema.pre('validate', function (next) {
    if (!this.seo) this.seo = {};

    const name = (this.name || '').trim();
    const description = (this.description || `${name} services`).trim();

    if (!this.seo.metaTitle && name) this.seo.metaTitle = name;
    if (!this.seo.metaDescription && description) this.seo.metaDescription = description;

    this.seo.metaTitle = (this.seo.metaTitle || '').trim().slice(0, SEO_TITLE_MAX);
    this.seo.metaDescription = (this.seo.metaDescription || '').trim().slice(0, SEO_DESCRIPTION_MAX);

    if ((!this.seo.canonicalUrl || this.isModified('slug')) && this.slug) {
        this.seo.canonicalUrl = `/services/${this.slug}`;
    }
    if (!this.seo.ogTitle) this.seo.ogTitle = this.seo.metaTitle;
    if (!this.seo.ogDescription) this.seo.ogDescription = this.seo.metaDescription;

    if (Array.isArray(this.seo.keywords)) {
        this.seo.keywords = [...new Set(this.seo.keywords.map((keyword) => (keyword || '').trim().toLowerCase()).filter(Boolean))];
    }

    if (this.isActive && (!this.seo.metaTitle || !this.seo.metaDescription)) {
        return next(new Error('Active categories must include metaTitle and metaDescription'));
    }

    return next();
});

categorySchema.index({ slug: 1, isActive: 1 });
categorySchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('Category', categorySchema);
