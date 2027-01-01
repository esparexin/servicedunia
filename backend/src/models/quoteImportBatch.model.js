const mongoose = require('mongoose');
const { QUOTE_IMPORT_BATCH_STATUSES, QUOTE_IMPORT_MODES } = require('../constants');

const quoteImportBatchSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    templateVersion: { type: String, default: 'v2', trim: true },
    mode: { type: String, enum: QUOTE_IMPORT_MODES, required: true },
    status: { type: String, enum: QUOTE_IMPORT_BATCH_STATUSES, default: 'previewing' },
    fileName: { type: String, default: null, trim: true },
    totalRows: { type: Number, default: 0, min: 0 },
    validRows: { type: Number, default: 0, min: 0 },
    invalidRows: { type: Number, default: 0, min: 0 },
    appliedRows: { type: Number, default: 0, min: 0 },
    idempotencyKey: { type: String, default: null, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true },
);

quoteImportBatchSchema.index({ createdAt: -1 });
quoteImportBatchSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);

module.exports = mongoose.model('QuoteImportBatch', quoteImportBatchSchema);
