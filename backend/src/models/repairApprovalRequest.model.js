const mongoose = require('mongoose');
const { APPROVAL_DECISIONS, APPROVAL_STATUS, AUTHORIZATION_METHODS, NOTIFICATION_CHANNELS } = require('../constants');

const repairApprovalRequestSchema = new mongoose.Schema(
  {
    jobSheet: { type: mongoose.Schema.Types.ObjectId, ref: 'JobSheet', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    estimateVersion: { type: Number, required: true, min: 1 },
    estimateTotal: { type: Number, required: true, min: 0 },
    contactRevision: { type: Number, required: true, min: 1 },
    status: { type: String, enum: Object.values(APPROVAL_STATUS), default: APPROVAL_STATUS.PENDING, index: true },
    actionable: { type: Boolean, default: true },
    approveTokenHash: { type: String, sparse: true, unique: true },
    rejectTokenHash: { type: String, sparse: true, unique: true },
    viewTokenHash: { type: String, sparse: true, unique: true },
    accessTokenVersion: { type: Number, default: 1 },
    expiresAt: { type: Date, required: true, index: true },
    decision: { type: String, enum: Object.values(APPROVAL_DECISIONS) },
    authorizationMethod: { type: String, enum: Object.values(AUTHORIZATION_METHODS) },
    channel: { type: String, enum: Object.values(NOTIFICATION_CHANNELS), default: NOTIFICATION_CHANNELS.EMAIL },
    decidedAt: { type: Date },
    supersededReason: { type: String, trim: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    requestedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, optimisticConcurrency: true },
);

repairApprovalRequestSchema.index(
  { jobSheet: 1 },
  { unique: true, partialFilterExpression: { actionable: true } },
);

module.exports = mongoose.model('RepairApprovalRequest', repairApprovalRequestSchema);
