const mongoose = require('mongoose');
const { APPS, AUDIT_OUTCOMES } = require('../constants');

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    actorEmail: { type: String, default: '', trim: true },
    actorRole: { type: String, default: '', trim: true },
    app: {
      type: String,
      enum: Object.values(APPS),
      required: true,
      index: true,
    },
    action: { type: String, required: true, trim: true, index: true },
    resourceType: { type: String, required: true, trim: true },
    resourceId: { type: String, default: null, trim: true },
    summary: { type: String, required: true, trim: true },
    outcome: {
      type: String,
      enum: Object.values(AUDIT_OUTCOMES),
      default: AUDIT_OUTCOMES.SUCCESS,
      index: true,
    },
    metadata: { type: mongoose.Schema.Types.Mixed, default: undefined },
    requestId: { type: String, default: undefined, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ app: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
