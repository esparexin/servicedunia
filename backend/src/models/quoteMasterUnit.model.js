const mongoose = require('mongoose');

const quoteMasterUnitSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    name: { type: String, required: true, trim: true },
    symbol: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  },
  { timestamps: true },
);

quoteMasterUnitSchema.index({ name: 1 });

module.exports = mongoose.model('QuoteMasterUnit', quoteMasterUnitSchema);
