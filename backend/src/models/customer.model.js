const mongoose = require('mongoose');
const { normalizePhoneDigits } = require('../utils/tokens');
const { attachSoftDelete } = require('./shared/softDelete.schema');

const contactAuditSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    previousValue: { type: String },
    nextValue: { type: String },
    reason: { type: String, trim: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    normalizedPhone: { type: String, required: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    emailConfirmedAt: { type: Date, default: null },
    contactRevision: { type: Number, default: 1 },
    contactAudit: { type: [contactAuditSchema], default: [], select: false },
    isDeleted: { type: Boolean, default: false, select: false },
  },
  { timestamps: true },
);

customerSchema.pre('validate', function (next) {
  if (this.phone) {
    this.normalizedPhone = normalizePhoneDigits(this.phone);
  }
  next();
});

customerSchema.index({ name: 'text', phone: 'text', email: 'text' });
customerSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
customerSchema.index({ normalizedPhone: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
attachSoftDelete(customerSchema);

module.exports = mongoose.model('Customer', customerSchema);
