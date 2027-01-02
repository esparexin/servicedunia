const mongoose = require('mongoose');
const Category = require('./category.model');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../constants');
const { attachSoftDelete } = require('./shared/softDelete.schema');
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

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
    geo: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { _id: false },
);

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    shortDescription: { type: String, trim: true },
    description: { type: String, trim: true },
    seo: { type: seoSchema, default: () => ({}) },
    seoTitle: { type: String, trim: true, maxlength: SEO_TITLE_MAX },
    seoDescription: { type: String, trim: true, maxlength: SEO_DESCRIPTION_MAX },
    location: { type: locationSchema, default: () => ({}) },
    faqItems: [faqItemSchema],
    reviewSummary: reviewSummarySchema,
    price: { type: String },
    image: {
      public_id: { type: String },
      secure_url: { type: String },
    },
    images: { type: [galleryImageSchema], default: [] },
    deviceTypes: { type: [{ type: String, enum: Object.values(DEVICE_TYPES) }], default: [] },
    supportedBrands: [{ type: mongoose.Schema.Types.ObjectId, ref: 'DeviceBrand' }],
    supportedModelFamilies: { type: [String], default: [] },
    symptomKeys: { type: [String], default: [] },
    technicalGuide: {
      type: {
        possibleCauses: { type: [String], default: [] },
        diagnosisOptions: { type: [String], default: [] },
        repairVsReplace: { type: String, trim: true, default: '' },
        costAndWarranty: { type: String, trim: true, default: '' },
        limitations: { type: [String], default: [] },
      },
      _id: false,
      default: undefined,
    },
    isSpecialist: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    navVisible: { ...NAV_VISIBLE_FIELD },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    isDeleted: { type: Boolean, default: false, select: false },
    deletedAt: { type: Date, default: null, select: false },
  },
  { timestamps: true },
);

attachStatusVirtuals(serviceSchema);
attachSlugLock(serviceSchema);

serviceSchema.pre('validate', async function (next) {
  try {
    const title = (this.title || '').trim();
    const descriptionSource = (this.shortDescription || this.description || title || '').trim();

    let canonicalPath = '';
    if (this.slug && (!this.seo?.canonicalUrl || this.isModified('slug') || this.isModified('category'))) {
      const category = await Category.findById(this.category).select('slug').lean();
      canonicalPath = category && category.slug ? `/services/${category.slug}/${this.slug}` : `/services/${this.slug}`;
    }

    if (Array.isArray(this.images) && this.images.length > 0 && this.images[0]?.secure_url) {
      this.image = {
        ...(this.images[0].public_id ? { public_id: this.images[0].public_id } : {}),
        secure_url: this.images[0].secure_url,
      };
    }

    normalizeSeoFields(this, {
      titleFallback: title,
      descriptionFallback: descriptionSource,
      canonicalPath,
      ogImageFallback: this.images?.[0]?.secure_url || this.image?.secure_url || '',
      syncLegacy: true,
    });

    if (!this.location) this.location = {};

    if (this.status === CONTENT_STATUS.PUBLISHED && (!this.seo.metaTitle || !this.seo.metaDescription)) {
      return next(new Error('Published services must include metaTitle and metaDescription'));
    }

    return next();
  } catch (error) {
    return next(error);
  }
});

serviceSchema.index({ title: 'text' });
serviceSchema.index({ category: 1 });
serviceSchema.index({ isPopular: 1 });
serviceSchema.index({ slug: 1, status: 1, isDeleted: 1 });
serviceSchema.index({ status: 1, createdAt: -1 });
serviceSchema.index({ status: 1, category: 1, isPopular: -1 });
serviceSchema.index({ status: 1, symptomKeys: 1 });
attachSoftDelete(serviceSchema);

module.exports = mongoose.model('Service', serviceSchema);
