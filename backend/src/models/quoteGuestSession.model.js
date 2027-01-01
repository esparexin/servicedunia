const mongoose = require('mongoose');

const customerAddressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: null, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    landmark: { type: String, default: null, trim: true },
  },
  { _id: false },
);

const quoteGuestSessionSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    sessionTokenHash: { type: String, required: true, unique: true, trim: true },
    customerName: { type: String, default: null, trim: true },
    customerEmail: { type: String, default: null, trim: true, lowercase: true },
    customerPhone: { type: String, default: null, trim: true },
    customerAddress: { type: customerAddressSchema, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

quoteGuestSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('QuoteGuestSession', quoteGuestSessionSchema);
