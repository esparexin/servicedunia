const mongoose = require('mongoose');
const { attachSoftDelete } = require('./shared/softDelete.schema');
const {
  APPROVAL_DECISIONS,
  APPROVAL_STATUS,
  AUTHORIZATION_METHODS,
  BILL_STATUS,
  FULFILLMENT_MODES,
  JOB_SHEET_STATUS,
  NOTIFICATION_CHANNELS,
} = require('../constants');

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

const expenseEntrySchema = new mongoose.Schema(
  {
    partDescription: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    actualPurchaseCost: { type: Number, required: true, min: 0 },
    purchasedAt: { type: Date, default: Date.now },
    purchaseReference: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true },
);

const billSchema = new mongoose.Schema(
  {
    billNumber: { type: String, required: true, trim: true },
    nonGstNotice: { type: String, required: true, trim: true },
    status: { type: String, enum: Object.values(BILL_STATUS), default: BILL_STATUS.FINALIZED },
    estimateVersion: { type: Number },
    lineItems: { type: [estimateLineSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    notes: { type: String, trim: true, default: '' },
    finalizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    finalizedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const paymentSummarySchema = new mongoose.Schema(
  {
    totalPaid: { type: Number, default: 0, min: 0 },
    totalAdvance: { type: Number, default: 0, min: 0 },
    totalRefunded: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, default: 0, min: 0 },
    refundableCredit: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const warrantySchema = new mongoose.Schema(
  {
    applicable: { type: Boolean, default: false },
    durationDays: { type: Number, default: 0, min: 0 },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    coveredScope: { type: String, trim: true, default: '' },
    terms: { type: String, trim: true, default: '' },
    exclusions: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

const jobSheetSchema = new mongoose.Schema(
  {
    jobNumber: { type: String, required: true, unique: true, trim: true },
    parentJobSheet: { type: mongoose.Schema.Types.ObjectId, ref: 'JobSheet', default: null, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true, index: true },
    fulfillmentMode: { type: String, enum: Object.values(FULFILLMENT_MODES), default: FULFILLMENT_MODES.WALK_IN },
    reportedProblem: { type: String, required: true, trim: true },
    physicalCondition: { type: String, trim: true, default: '' },
    receivedAccessories: { type: String, trim: true, default: '' },
    receivedAt: { type: Date, default: Date.now },
    staffNotes: { type: String, trim: true, default: '', select: false },
    internalNotes: { type: String, trim: true, default: '', select: false },
    expenses: { type: [expenseEntrySchema], default: [], select: false },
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
    bill: { type: billSchema, default: null },
    paymentSummary: { type: paymentSummarySchema, default: () => ({}) },
    warranty: { type: warrantySchema, default: () => ({ applicable: false }) },
    testingSummary: { type: String, trim: true, default: '' },
    returnedWithoutRepairAt: { type: Date, default: null },
    returnReason: { type: String, trim: true, default: '' },
    deliveredToName: { type: String, trim: true, default: '' },
    deliveryNotes: { type: String, trim: true, default: '' },
    deliveredAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    contactRevisionSnapshot: { type: Number, default: 1 },
    access: {
      tokenHash: { type: String, required: true, unique: true, select: false },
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

jobSheetSchema.index({ 'bill.billNumber': 1 }, { unique: true, sparse: true });
attachSoftDelete(jobSheetSchema);

module.exports = mongoose.model('JobSheet', jobSheetSchema);
