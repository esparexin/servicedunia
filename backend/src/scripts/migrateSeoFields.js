require('dotenv').config();
const mongoose = require('mongoose');
const slugify = require('slugify');

const Service = require('../models/service.model');
const Blog = require('../models/blog.model');
const Category = require('../models/category.model');

const SEO_TITLE_MAX = 70;
const SEO_DESCRIPTION_MAX = 160;
const DEFAULT_CITY = 'Macherla';
const DEFAULT_STATE = 'Andhra Pradesh';
const LEGACY_DEFAULT_CITY = 'Bangalore';
const LEGACY_DEFAULT_STATE = 'Karnataka';

const STOP_WORDS = new Set([
    'and', 'for', 'the', 'with', 'from', 'that', 'this', 'your',
    'our', 'you', 'are', 'was', 'were', 'have', 'has', 'had', 'into',
    'best', 'top', 'near'
]);

const trimText = (value) => (typeof value === 'string' ? value.trim() : '');
const cut = (value, max) => trimText(value).slice(0, max);
const matchesValue = (value, expected) => trimText(value).toLowerCase() === expected.toLowerCase();

const buildKeywords = (...sources) => {
    const words = sources
        .map((source) => trimText(source).toLowerCase())
        .join(' ')
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));

    return [...new Set(words)].slice(0, 15);
};

const normalizeSeo = ({
    seo,
    legacyTitle,
    legacyDescription,
    titleFallback,
    descriptionFallback,
    canonicalFallback,
    ogImageFallback
}) => {
    const currentSeo = seo || {};

    const metaTitle = cut(
        currentSeo.metaTitle || legacyTitle || titleFallback,
        SEO_TITLE_MAX
    );
    const metaDescription = cut(
        currentSeo.metaDescription || legacyDescription || descriptionFallback || titleFallback,
        SEO_DESCRIPTION_MAX
    );

    const keywords = Array.isArray(currentSeo.keywords) && currentSeo.keywords.length > 0
        ? [...new Set(currentSeo.keywords.map((keyword) => trimText(keyword).toLowerCase()).filter(Boolean))]
        : buildKeywords(metaTitle, metaDescription, DEFAULT_CITY, DEFAULT_STATE, 'palnadu');

    return {
        metaTitle,
        metaDescription,
        keywords,
        canonicalUrl: trimText(currentSeo.canonicalUrl || canonicalFallback),
        ogTitle: cut(currentSeo.ogTitle || metaTitle, SEO_TITLE_MAX),
        ogDescription: cut(currentSeo.ogDescription || metaDescription, SEO_DESCRIPTION_MAX),
        ogImage: trimText(currentSeo.ogImage || ogImageFallback)
    };
};

const migrateServices = async () => {
    const categories = await Category.find().select('slug').lean();
    const categoryMap = new Map(categories.map((category) => [String(category._id), category.slug]));

    const services = await Service.find({});
    let updated = 0;

    for (const service of services) {
        if (!service.slug && service.title) {
            service.slug = slugify(service.title, { lower: true, strict: true });
        }

        const categorySlug = service.category ? categoryMap.get(String(service.category)) : null;
        const canonicalFallback = service.slug
            ? categorySlug
                ? `/services/${categorySlug}/${service.slug}`
                : `/services/${service.slug}`
            : '';

        const seo = normalizeSeo({
            seo: service.seo,
            legacyTitle: service.seoTitle,
            legacyDescription: service.seoDescription,
            titleFallback: service.title,
            descriptionFallback: service.shortDescription || service.description || service.title,
            canonicalFallback,
            ogImageFallback: service.image && service.image.secure_url ? service.image.secure_url : ''
        });

        service.seo = seo;
        service.seoTitle = seo.metaTitle;
        service.seoDescription = seo.metaDescription;

        if (!service.location) service.location = {};
        if (!service.location.city || matchesValue(service.location.city, LEGACY_DEFAULT_CITY)) {
            service.location.city = DEFAULT_CITY;
        }
        if (!service.location.state || matchesValue(service.location.state, LEGACY_DEFAULT_STATE)) {
            service.location.state = DEFAULT_STATE;
        }

        if (!Array.isArray(service.faqItems)) service.faqItems = [];

        if (service.reviewSummary) {
            if (typeof service.reviewSummary.ratingValue === 'number') {
                service.reviewSummary.ratingValue = Math.max(0, Math.min(5, service.reviewSummary.ratingValue));
            }
            if (typeof service.reviewSummary.reviewCount === 'number' && service.reviewSummary.reviewCount < 0) {
                service.reviewSummary.reviewCount = 0;
            }
        }

        if (service.isModified()) {
            await service.save();
            updated += 1;
        }
    }

    return { scanned: services.length, updated };
};

const migrateBlogs = async () => {
    const blogs = await Blog.find({});
    let updated = 0;

    for (const blog of blogs) {
        if (!blog.slug && blog.title) {
            blog.slug = slugify(blog.title, { lower: true, strict: true });
        }

        const seo = normalizeSeo({
            seo: blog.seo,
            legacyTitle: blog.seoTitle,
            legacyDescription: blog.seoDescription,
            titleFallback: blog.title,
            descriptionFallback: blog.excerpt || blog.content || blog.title,
            canonicalFallback: blog.slug ? `/blog/${blog.slug}` : '',
            ogImageFallback: blog.image || ''
        });

        blog.seo = seo;
        blog.seoTitle = seo.metaTitle;
        blog.seoDescription = seo.metaDescription;

        if (!Array.isArray(blog.faqItems)) blog.faqItems = [];

        if (blog.reviewSummary) {
            if (typeof blog.reviewSummary.ratingValue === 'number') {
                blog.reviewSummary.ratingValue = Math.max(0, Math.min(5, blog.reviewSummary.ratingValue));
            }
            if (typeof blog.reviewSummary.reviewCount === 'number' && blog.reviewSummary.reviewCount < 0) {
                blog.reviewSummary.reviewCount = 0;
            }
        }

        if (blog.isModified()) {
            await blog.save();
            updated += 1;
        }
    }

    return { scanned: blogs.length, updated };
};

const migrateCategories = async () => {
    const categories = await Category.find({});
    let updated = 0;

    for (const category of categories) {
        if (!category.slug && category.name) {
            category.slug = slugify(category.name, { lower: true, strict: true });
        }

        const seo = normalizeSeo({
            seo: category.seo,
            legacyTitle: '',
            legacyDescription: '',
            titleFallback: category.name,
            descriptionFallback: category.description || `${category.name} services`,
            canonicalFallback: category.slug ? `/services/${category.slug}` : '',
            ogImageFallback: ''
        });

        category.seo = seo;
        if (!Array.isArray(category.faqItems)) category.faqItems = [];

        if (category.reviewSummary) {
            if (typeof category.reviewSummary.ratingValue === 'number') {
                category.reviewSummary.ratingValue = Math.max(0, Math.min(5, category.reviewSummary.ratingValue));
            }
            if (typeof category.reviewSummary.reviewCount === 'number' && category.reviewSummary.reviewCount < 0) {
                category.reviewSummary.reviewCount = 0;
            }
        }

        if (category.isModified()) {
            await category.save();
            updated += 1;
        }
    }

    return { scanned: categories.length, updated };
};

const run = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is missing. Add it to backend/.env before running this script.');
    }

    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'servicedunia' });

    const [services, blogs, categories] = await Promise.all([
        migrateServices(),
        migrateBlogs(),
        migrateCategories()
    ]);

    console.log('SEO migration complete');
    console.log('Services:', services);
    console.log('Blogs:', blogs);
    console.log('Categories:', categories);
};

if (require.main === module) {
    run()
        .catch((error) => {
            console.error('SEO migration failed:', error.message);
            process.exitCode = 1;
        })
        .finally(async () => {
            await mongoose.disconnect();
        });
}

module.exports = {
    run,
    migrateServices,
    migrateBlogs,
    migrateCategories
};
