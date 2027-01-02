const mongoose = require('mongoose');
const {
  CONTENT_STATUS,
  DEVICE_TYPES,
  HARDWARE_ARCHITECTURES,
  UPGRADE_COMPATIBILITY,
} = require('../constants');
const { SLUG_LOCKED_FIELD, STATUS_FIELD, attachSlugLock, attachStatusVirtuals } = require('./shared/publication.schema');

const verificationSourceSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    url: { type: String, required: true, trim: true, maxlength: 400 },
  },
  { _id: false },
);

const deviceModelSchema = new mongoose.Schema(
  {
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeviceBrand',
      required: [true, 'Brand reference is required'],
      index: true,
    },
    modelFamily: { type: String, required: true, trim: true, maxlength: 60 },
    modelName: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    deviceType: { type: String, enum: Object.values(DEVICE_TYPES), required: true },
    generation: { type: String, trim: true, default: '', maxlength: 80 },
    releaseYear: { type: Number, min: 1995, max: 2035 },
    architecture: {
      type: String,
      enum: Object.values(HARDWARE_ARCHITECTURES),
      default: HARDWARE_ARCHITECTURES.UNKNOWN,
    },
    modelIdentifiers: { type: [String], default: [] },
    hardwareSummary: { type: String, trim: true, default: '', maxlength: 300 },
    ramCompatibility: {
      type: String,
      enum: Object.values(UPGRADE_COMPATIBILITY),
      default: UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE,
    },
    storageCompatibility: {
      type: String,
      enum: Object.values(UPGRADE_COMPATIBILITY),
      default: UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE,
    },
    compatibilityNote: { type: String, trim: true, default: '', maxlength: 300 },
    commonSymptomKeys: { type: [String], default: [] },
    relatedServiceSlugs: { type: [String], default: [] },
    verificationSources: { type: [verificationSourceSchema], default: [] },
    lastVerifiedAt: { type: String, trim: true, maxlength: 40 },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
  },
  { timestamps: true },
);

attachStatusVirtuals(deviceModelSchema);
attachSlugLock(deviceModelSchema);

deviceModelSchema.pre('validate', function (next) {
  if (!Object.values(CONTENT_STATUS).includes(this.status)) {
    this.status = CONTENT_STATUS.DRAFT;
  }
  const dedupe = (list, max) =>
    Array.from(new Set((list || []).map((v) => String(v || '').trim()).filter(Boolean))).slice(0, max);
  this.modelIdentifiers = dedupe(this.modelIdentifiers, 25);
  this.commonSymptomKeys = dedupe(this.commonSymptomKeys, 20);
  this.relatedServiceSlugs = dedupe(this.relatedServiceSlugs.map((s) => String(s).toLowerCase()), 12);
  return next();
});

deviceModelSchema.index({ brand: 1, slug: 1 }, { unique: true });
deviceModelSchema.index({ status: 1, brand: 1, modelFamily: 1, modelName: 1 });
deviceModelSchema.index({ status: 1, deviceType: 1, architecture: 1 });
deviceModelSchema.index({ modelIdentifiers: 1 });
deviceModelSchema.index({ modelName: 'text', modelFamily: 'text', modelIdentifiers: 'text', generation: 'text' });

module.exports = mongoose.model('DeviceModel', deviceModelSchema);
