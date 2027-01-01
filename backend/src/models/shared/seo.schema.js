const mongoose = require('mongoose');
const { isPermittedCanonicalUrl, normalizeCanonicalUrl, stripBrandSuffix } = require('@servicedunia/contracts');
const { SEO_LIMITS } = require('../../constants');

const SEO_TITLE_MAX = SEO_LIMITS.TITLE_MAX;
const SEO_DESCRIPTION_MAX = SEO_LIMITS.DESCRIPTION_MAX;

const seoSchema = new mongoose.Schema(
  {
    metaTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: SEO_TITLE_MAX,
    },
    metaDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: SEO_DESCRIPTION_MAX,
    },
    keywords: [{ type: String, trim: true, lowercase: true }],
    canonicalUrl: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => isPermittedCanonicalUrl(value),
        message: 'Canonical URL must reference a valid public www.servicedunia.com path',
      },
    },
    ogTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
    ogDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
    ogImage: { type: String, trim: true },
  },
  { _id: false },
);

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, trim: true },
    answer: { type: String, trim: true },
  },
  { _id: false },
);

const reviewSummarySchema = new mongoose.Schema(
  {
    ratingValue: { type: Number, min: 0, max: 5 },
    reviewCount: { type: Number, min: 0 },
  },
  { _id: false },
);

/**
 * Normalize canonical SEO subdocument fields on Mongoose documents before validation.
 */
function normalizeSeoFields(doc, { titleFallback, descriptionFallback, canonicalPath, ogImageFallback, syncLegacy = false }) {
  if (!doc.seo) doc.seo = {};

  if (syncLegacy) {
    if (doc.isModified('seoTitle') && doc.seoTitle) doc.seo.metaTitle = doc.seoTitle;
    if (doc.isModified('seoDescription') && doc.seoDescription) doc.seo.metaDescription = doc.seoDescription;
    if (!doc.seo.metaTitle && doc.seoTitle) doc.seo.metaTitle = doc.seoTitle;
    if (!doc.seo.metaDescription && doc.seoDescription) doc.seo.metaDescription = doc.seoDescription;
  }

  if (!doc.seo.metaTitle && titleFallback) doc.seo.metaTitle = titleFallback;
  if (!doc.seo.metaDescription && descriptionFallback) doc.seo.metaDescription = descriptionFallback;

  const cleanedMetaTitle = stripBrandSuffix(doc.seo.metaTitle || '') || (doc.seo.metaTitle || '').trim();
  doc.seo.metaTitle = cleanedMetaTitle.slice(0, SEO_TITLE_MAX);
  doc.seo.metaDescription = (doc.seo.metaDescription || '').trim().slice(0, SEO_DESCRIPTION_MAX);

  if (canonicalPath && (!doc.seo.canonicalUrl || doc.isModified('slug'))) {
    doc.seo.canonicalUrl = canonicalPath;
  } else if (doc.seo.canonicalUrl) {
    const normalizedCanonical = normalizeCanonicalUrl(doc.seo.canonicalUrl);
    if (normalizedCanonical) doc.seo.canonicalUrl = normalizedCanonical;
  }
  if (!doc.seo.ogTitle) doc.seo.ogTitle = doc.seo.metaTitle;
  if (!doc.seo.ogDescription) doc.seo.ogDescription = doc.seo.metaDescription;
  if (!doc.seo.ogImage && ogImageFallback) doc.seo.ogImage = ogImageFallback;

  if (Array.isArray(doc.seo.keywords)) {
    doc.seo.keywords = [
      ...new Set(doc.seo.keywords.map((k) => (k || '').trim().toLowerCase()).filter(Boolean)),
    ];
  }

  if (syncLegacy) {
    doc.seoTitle = doc.seo.metaTitle;
    doc.seoDescription = doc.seo.metaDescription;
  }
}

module.exports = {
  SEO_TITLE_MAX,
  SEO_DESCRIPTION_MAX,
  seoSchema,
  faqItemSchema,
  reviewSummarySchema,
  normalizeSeoFields,
};
