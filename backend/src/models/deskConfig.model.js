const mongoose = require('mongoose');
const { DEVICE_TYPES, FULFILLMENT_MODES, NON_GST_NOTICE, PAYMENT_METHODS } = require('../constants');

const commonProblemPresetSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    deviceTypes: { type: [{ type: String, enum: Object.values(DEVICE_TYPES) }], default: [] },
  },
  { _id: false },
);

const deskConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true, immutable: true },
    enabledDeviceTypes: {
      type: [{ type: String, enum: Object.values(DEVICE_TYPES) }],
      default: () => Object.values(DEVICE_TYPES),
    },
    enabledFulfillmentModes: {
      type: [{ type: String, enum: Object.values(FULFILLMENT_MODES) }],
      default: () => Object.values(FULFILLMENT_MODES),
    },
    enabledPaymentMethods: {
      type: [{ type: String, enum: Object.values(PAYMENT_METHODS) }],
      default: () => Object.values(PAYMENT_METHODS),
    },
    physicalConditionPresets: { type: [String], default: [] },
    receivedAccessoriesPresets: { type: [String], default: [] },
    commonProblemPresets: { type: [commonProblemPresetSchema], default: [] },
    warrantyDurationPresets: { type: [Number], default: [30, 90, 180, 365] },
    defaultWarrantyDays: { type: Number, default: 30 },
    nonGstNotice: { type: String, trim: true, default: NON_GST_NOTICE },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model('DeskConfig', deskConfigSchema);
