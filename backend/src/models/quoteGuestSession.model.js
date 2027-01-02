const mongoose = require('mongoose');
const { quoteAddressSchema } = require('./shared/quoteAddress.schema');

const quoteGuestSessionSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    sessionTokenHash: { type: String, required: true, unique: true, trim: true },
    customerName: { type: String, default: null, trim: true },
    customerEmail: { type: String, default: null, trim: true, lowercase: true },
    customerPhone: { type: String, default: null, trim: true },
    customerAddress: { type: quoteAddressSchema, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

quoteGuestSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('QuoteGuestSession', quoteGuestSessionSchema);
