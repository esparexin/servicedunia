const mongoose = require('mongoose');
const Category = require('./category.model');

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

const locationSchema = new mongoose.Schema(
    {
        city: { type: String, trim: true, default: 'Macherla' },
        state: { type: String, trim: true, default: 'Andhra Pradesh' },
        pincode: { type: String, trim: true },
        geo: {
            lat: { type: Number },
            lng: { type: Number }
        }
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

const serviceSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: [true, 'Category is required']
        },
        shortDescription: {
            type: String,
            trim: true
        },
        description: {
            type: String,
            trim: true
        },
        seo: {
            type: seoSchema,
            default: () => ({})
        },
        // Legacy SEO fields kept for backward compatibility with existing API clients.
        seoTitle: {
            type: String,
            trim: true,
            maxlength: SEO_TITLE_MAX
        },
        seoDescription: {
            type: String,
            trim: true,
            maxlength: SEO_DESCRIPTION_MAX
        },
        location: {
            type: locationSchema,
            default: () => ({})
        },
        faqItems: [faqItemSchema],
        reviewSummary: reviewSummarySchema,
        price: {
            type: String
        },
        image: {
            public_id: { type: String },
            secure_url: { type: String }
        },
        isPopular: {
            type: Boolean,
            default: false
        },
        isActive: {
            type: Boolean,
            default: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        },
        isDeleted: {
            type: Boolean,
            default: false,
            select: false
        },
        deletedAt: {
            type: Date,
            default: null,
            select: false
        }
    },
    {
        timestamps: true
    }
);

serviceSchema.pre('validate', async function (next) {
    try {
        if (!this.seo) this.seo = {};

        const title = (this.title || '').trim();
        const descriptionSource = (this.shortDescription || this.description || title || '').trim();

        if (this.isModified('seoTitle') && this.seoTitle) this.seo.metaTitle = this.seoTitle;
        if (this.isModified('seoDescription') && this.seoDescription) this.seo.metaDescription = this.seoDescription;

        if (!this.seo.metaTitle && this.seoTitle) this.seo.metaTitle = this.seoTitle;
        if (!this.seo.metaDescription && this.seoDescription) this.seo.metaDescription = this.seoDescription;

        if (!this.seo.metaTitle && title) this.seo.metaTitle = title;
        if (!this.seo.metaDescription && descriptionSource) this.seo.metaDescription = descriptionSource;

        this.seo.metaTitle = (this.seo.metaTitle || '').trim().slice(0, SEO_TITLE_MAX);
        this.seo.metaDescription = (this.seo.metaDescription || '').trim().slice(0, SEO_DESCRIPTION_MAX);

        if (!this.seo.ogTitle) this.seo.ogTitle = this.seo.metaTitle;
        if (!this.seo.ogDescription) this.seo.ogDescription = this.seo.metaDescription;
        if (!this.seo.ogImage && this.image && this.image.secure_url) this.seo.ogImage = this.image.secure_url;

        if (Array.isArray(this.seo.keywords)) {
            this.seo.keywords = [...new Set(this.seo.keywords.map((keyword) => (keyword || '').trim().toLowerCase()).filter(Boolean))];
        }

        const shouldGenerateCanonical =
            this.slug && (!this.seo.canonicalUrl || this.isModified('slug') || this.isModified('category'));

        if (shouldGenerateCanonical) {
            const category = await Category.findById(this.category).select('slug').lean();
            this.seo.canonicalUrl = category && category.slug ? `/services/${category.slug}/${this.slug}` : `/services/${this.slug}`;
        }

        if (!this.location) this.location = {};
        if (!this.location.city) this.location.city = 'Macherla';
        if (!this.location.state) this.location.state = 'Andhra Pradesh';

        this.seoTitle = this.seo.metaTitle;
        this.seoDescription = this.seo.metaDescription;

        if (this.isActive && (!this.seo.metaTitle || !this.seo.metaDescription)) {
            return next(new Error('Active services must include metaTitle and metaDescription'));
        }

        return next();
    } catch (error) {
        return next(error);
    }
});

// Indexes
serviceSchema.index({ title: 'text' });
serviceSchema.index({ category: 1 });
serviceSchema.index({ isPopular: 1 });
serviceSchema.index({ isActive: 1 });
serviceSchema.index({ slug: 1, isActive: 1, isDeleted: 1 });
serviceSchema.index({ isActive: 1, createdAt: -1 });

// Pre-find middleware to exclude soft-deleted records by default
serviceSchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});

module.exports = mongoose.model('Service', serviceSchema);
