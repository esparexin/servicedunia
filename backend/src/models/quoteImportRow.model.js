const mongoose = require('mongoose');
const { QUOTE_IMPORT_ROW_STATUSES } = require('../constants');

const quoteImportRowSchema = new mongoose.Schema(
  {
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteImportBatch', required: true, index: true },
    rowNumber: { type: Number, required: true, min: 1 },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteProduct', default: null },
    rawData: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: String, enum: QUOTE_IMPORT_ROW_STATUSES, default: 'pending' },
    errors: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true, suppressReservedKeysWarning: true },
);

quoteImportRowSchema.index({ batchId: 1, rowNumber: 1 }, { unique: true });

module.exports = mongoose.model('QuoteImportRow', quoteImportRowSchema);
