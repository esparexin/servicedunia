const mongoose = require('mongoose');

const quoteMasterModelSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'DeviceBrand', default: null, index: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteCategory', default: null, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    modelNumber: { type: String, default: null, trim: true },
    mpn: { type: String, default: null, trim: true },
    barcode: { type: String, default: null, trim: true },
    gtin: { type: String, default: null, trim: true },
  },
  { timestamps: true },
);

quoteMasterModelSchema.index({ name: 1 });

module.exports = mongoose.model('QuoteMasterModel', quoteMasterModelSchema);
