const mongoose = require('mongoose');
const { PAYMENT_METHODS, PAYMENT_RECORD_STATUS, PAYMENT_TYPES } = require('../constants');

const paymentTransactionSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    jobSheet: { type: mongoose.Schema.Types.ObjectId, ref: 'JobSheet', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    billNumber: { type: String, trim: true, default: '' },
    kind: { type: String, enum: Object.values(PAYMENT_TYPES), required: true },
    method: { type: String, enum: Object.values(PAYMENT_METHODS), required: true },
    amount: { type: Number, required: true, min: 0.01 },
    signedAmount: { type: Number, required: true },
    status: { type: String, enum: Object.values(PAYMENT_RECORD_STATUS), default: PAYMENT_RECORD_STATUS.RECORDED },
    referenceNumber: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    reason: { type: String, trim: true, default: '' },
    reversedTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTransaction', default: null },
    idempotencyKey: { type: String, trim: true, default: undefined },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

paymentTransactionSchema.index({ jobSheet: 1, recordedAt: -1 });
paymentTransactionSchema.index(
  { jobSheet: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);

module.exports = mongoose.model('PaymentTransaction', paymentTransactionSchema);
