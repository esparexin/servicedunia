const mongoose = require('mongoose');
const { APPROVAL_DECISIONS, APPROVAL_STATUS, AUTHORIZATION_METHODS, JOB_SHEET_STATUS, NOTIFICATION_CHANNELS } = require('../constants');

const estimateLineSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    chargeType: { type: String, enum: ['SERVICE', 'SPARE_PART'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitAmount: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const estimateVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true, min: 1 },
    diagnosis: { type: String, required: true, trim: true },
    proposedRepair: { type: String, required: true, trim: true },
    lineItems: { type: [estimateLineSchema], default: [] },
    serviceTotal: { type: Number, required: true, min: 0 },
    partsTotal: { type: Number, required: true, min: 0 },
    totalEstimatedAmount: { type: Number, required: true, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const jobSheetSchema = new mongoose.Schema(
  {
    jobNumber: { type: String, required: true, unique: true, trim: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true, index: true },
    reportedProblem: { type: String, required: true, trim: true },
    physicalCondition: { type: String, trim: true, default: '' },
    receivedAccessories: { type: String, trim: true, default: '' },
    receivedAt: { type: Date, default: Date.now },
    staffNotes: { type: String, trim: true, default: '', select: false },
    internalNotes: { type: String, trim: true, default: '', select: false },
    lifecycleStatus: { type: String, enum: Object.values(JOB_SHEET_STATUS), default: JOB_SHEET_STATUS.RECEIVED, index: true },
    currentEstimateVersion: { type: Number, default: 0 },
    estimates: { type: [estimateVersionSchema], default: [] },
    latestApproval: {
      requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairApprovalRequest' },
      status: { type: String, enum: Object.values(APPROVAL_STATUS), default: APPROVAL_STATUS.NOT_REQUESTED },
      estimateVersion: { type: Number },
      approvedAmount: { type: Number },
      decision: { type: String, enum: Object.values(APPROVAL_DECISIONS) },
      authorizationMethod: { type: String, enum: Object.values(AUTHORIZATION_METHODS) },
      channel: { type: String, enum: Object.values(NOTIFICATION_CHANNELS) },
      requestedAt: { type: Date },
      decidedAt: { type: Date },
      expiresAt: { type: Date },
    },
    testingSummary: { type: String, trim: true, default: '' },
    returnedWithoutRepairAt: { type: Date, default: null },
    returnReason: { type: String, trim: true, default: '' },
    deliveredAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    contactRevisionSnapshot: { type: Number, default: 1 },
    access: {
      tokenHash: { type: String, required: true, unique: true },
      tokenVersion: { type: Number, default: 1 },
      issuedAt: { type: Date, default: Date.now },
      expiresAt: { type: Date, default: null },
      revokedAt: { type: Date, default: null },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    isDeleted: { type: Boolean, default: false, select: false },
  },
  { timestamps: true, optimisticConcurrency: true },
);

jobSheetSchema.pre(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

module.exports = mongoose.model('JobSheet', jobSheetSchema);
