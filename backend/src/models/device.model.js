const mongoose = require('mongoose');
const { DEVICE_TYPES } = require('../constants');

const deviceSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    deviceType: { type: String, enum: Object.values(DEVICE_TYPES), required: true },
    brand: { type: String, required: true, trim: true },
    model: { type: String, trim: true, default: '' },
    serialOrImei: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    isDeleted: { type: Boolean, default: false, select: false },
  },
  { timestamps: true },
);

deviceSchema.index({ customer: 1, serialOrImei: 1 });

deviceSchema.pre(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

module.exports = mongoose.model('Device', deviceSchema);
