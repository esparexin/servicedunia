const mongoose = require('mongoose');
const { CONTENT_STATUS } = require('../constants');
const { galleryImageSchema } = require('./shared/gallery.schema');

const serviceAreaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    mandal: { type: String, default: '', trim: true },
    district: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    aliases: { type: [String], default: [] },
    geoNote: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: Object.values(CONTENT_STATUS),
      default: CONTENT_STATUS.DRAFT,
    },
    slugLocked: { type: Boolean, default: false },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const settingSchema = new mongoose.Schema({
  headerLogo: { type: String, default: '' },
  footerLogo: { type: String, default: '' },
  favicon: { type: String, default: '' },
  brandName: { type: String, default: '', trim: true },
  phoneDisplay: { type: String, default: '', trim: true },
  whatsappNumber: { type: String, default: '', trim: true },
  whatsappDiagnosisMessage: { type: String, default: '', trim: true },
  email: { type: String, default: '', trim: true },
  streetAddress: { type: String, default: '', trim: true },
  city: { type: String, default: '', trim: true },
  district: { type: String, default: '', trim: true },
  state: { type: String, default: '', trim: true },
  stateCode: { type: String, default: '', trim: true },
  postalCode: { type: String, default: '', trim: true },
  openingHoursLabel: { type: String, default: '', trim: true },
  googleMapsUrl: { type: String, default: '', trim: true },
  googleMapsEmbedUrl: { type: String, default: '', trim: true },
  googleBusinessProfileUrl: { type: String, default: '', trim: true },
  serviceAreas: { type: [serviceAreaSchema], default: [] },
  heroGallery: { type: [galleryImageSchema], default: [] },
  centerGallery: { type: [galleryImageSchema], default: [] },
  gtmId: { type: String, default: '', trim: true },
  ga4MeasurementId: { type: String, default: '', trim: true },
  gscVerification: { type: String, default: '', trim: true },
  bingVerification: { type: String, default: '', trim: true },
  quoteAutoIssue: { type: Boolean, default: false },
  quoteResponseTimeframe: { type: String, default: '', trim: true },
  quoteTerms: { type: String, default: '', trim: true },
  quoteGstin: { type: String, default: '', trim: true },
  quoteRulesInitialized: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Setting', settingSchema);
