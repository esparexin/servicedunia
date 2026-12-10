const mongoose = require('mongoose');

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
  gtmId: { type: String, default: '', trim: true },
  ga4MeasurementId: { type: String, default: '', trim: true },
  gscVerification: { type: String, default: '', trim: true },
  bingVerification: { type: String, default: '', trim: true },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Setting', settingSchema);
