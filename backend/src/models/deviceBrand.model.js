const mongoose = require('mongoose');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../constants');

const modelFamilySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    deviceType: { type: String, enum: Object.values(DEVICE_TYPES), required: true },
  },
  { _id: false },
);

const deviceBrandSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    deviceTypes: {
      type: [{ type: String, enum: Object.values(DEVICE_TYPES) }],
      required: true,
      validate: [(arr) => Array.isArray(arr) && arr.length > 0, 'At least one device type is required'],
    },
    modelFamilies: { type: [modelFamilySchema], default: [] },
    parentBrandSlug: { type: String, trim: true, lowercase: true, default: '' },
    aliases: { type: [String], default: [] },
    relationshipNote: { type: String, trim: true, default: '' },
    deskEnabled: { type: Boolean, default: true, index: true },
    publicStatus: {
      type: String,
      enum: Object.values(CONTENT_STATUS),
      default: CONTENT_STATUS.DRAFT,
      index: true,
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

deviceBrandSchema.index({ deskEnabled: 1, sortOrder: 1, name: 1 });
deviceBrandSchema.index({ publicStatus: 1, sortOrder: 1, name: 1 });

module.exports = mongoose.model('DeviceBrand', deviceBrandSchema);
