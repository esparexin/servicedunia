const {
  APPROVAL_STATUS,
  FULFILLMENT_MODES,
  publicJobSheetDtoSchema,
} = require('@servicedunia/contracts');

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());
const optIso = (val) => (val ? new Date(val).toISOString() : undefined);

function toPlain(doc) {
  return doc && typeof doc.toObject === 'function' ? doc.toObject() : doc;
}

function mapEstimateDto(est) {
  if (!est) return null;
  const obj = toPlain(est);
  return {
    version: obj.version,
    diagnosis: obj.diagnosis,
    proposedRepair: obj.proposedRepair,
    lineItems: (obj.lineItems || []).map((li) => ({
      label: li.label,
      chargeType: li.chargeType,
      quantity: li.quantity,
      unitAmount: li.unitAmount,
      lineTotal: li.lineTotal,
    })),
    serviceTotal: obj.serviceTotal,
    partsTotal: obj.partsTotal,
    totalEstimatedAmount: obj.totalEstimatedAmount,
    createdAt: toIso(obj.createdAt),
  };
}

function mapApprovalSnapshotDto(snap) {
  if (!snap) return { status: APPROVAL_STATUS.NOT_REQUESTED };
  const obj = toPlain(snap);
  const requestId = obj.requestId ? String(obj.requestId) : obj._id ? String(obj._id) : undefined;
  return {
    ...(requestId ? { requestId } : {}),
    status: obj.status || APPROVAL_STATUS.NOT_REQUESTED,
    ...(obj.estimateVersion !== undefined ? { estimateVersion: obj.estimateVersion } : {}),
    ...(obj.approvedAmount !== undefined && obj.approvedAmount !== null ? { approvedAmount: obj.approvedAmount } : {}),
    ...(obj.decision ? { decision: obj.decision } : {}),
    ...(obj.authorizationMethod ? { authorizationMethod: obj.authorizationMethod } : {}),
    ...(obj.channel ? { channel: obj.channel } : {}),
    ...(obj.requestedAt ? { requestedAt: toIso(obj.requestedAt) } : {}),
    ...(obj.decidedAt ? { decidedAt: toIso(obj.decidedAt) } : {}),
    ...(obj.expiresAt ? { expiresAt: toIso(obj.expiresAt) } : {}),
  };
}

function mapBillDto(bill) {
  if (!bill) return null;
  const obj = toPlain(bill);
  return {
    billNumber: obj.billNumber,
    nonGstNotice: obj.nonGstNotice,
    status: obj.status,
    ...(obj.estimateVersion !== undefined ? { estimateVersion: obj.estimateVersion } : {}),
    lineItems: (obj.lineItems || []).map((li) => ({
      label: li.label,
      chargeType: li.chargeType,
      quantity: li.quantity,
      unitAmount: li.unitAmount,
      lineTotal: li.lineTotal,
    })),
    subtotal: obj.subtotal,
    discountAmount: obj.discountAmount || 0,
    totalAmount: obj.totalAmount,
    ...(obj.notes ? { notes: obj.notes } : {}),
    finalizedAt: toIso(obj.finalizedAt),
  };
}

function mapWarrantyDto(warranty) {
  if (!warranty?.applicable) return null;
  const obj = toPlain(warranty);
  return {
    applicable: true,
    ...(obj.durationDays !== undefined ? { durationDays: obj.durationDays } : {}),
    ...(optIso(obj.startsAt) ? { startsAt: optIso(obj.startsAt) } : {}),
    ...(optIso(obj.expiresAt) ? { expiresAt: optIso(obj.expiresAt) } : {}),
    ...(obj.coveredScope ? { coveredScope: obj.coveredScope } : {}),
    ...(obj.terms ? { terms: obj.terms } : {}),
    ...(obj.exclusions ? { exclusions: obj.exclusions } : {}),
  };
}

function toPublicPaymentDto(tx) {
  const obj = toPlain(tx);
  return {
    _id: String(obj._id),
    receiptNumber: obj.receiptNumber,
    kind: obj.kind,
    method: obj.method,
    amount: obj.amount,
    signedAmount: obj.signedAmount,
    status: obj.status,
    ...(obj.referenceNumber ? { referenceNumber: obj.referenceNumber } : {}),
    ...(obj.notes ? { notes: obj.notes } : {}),
    ...(obj.reason ? { reason: obj.reason } : {}),
    ...(obj.reversedTransactionId ? { reversedTransactionId: String(obj.reversedTransactionId) } : {}),
    recordedAt: toIso(obj.recordedAt),
  };
}

function buildJobSheetBaseFields(obj, { includeFinancials = true } = {}) {
  const currentEstRaw =
    Array.isArray(obj.estimates) && obj.currentEstimateVersion > 0
      ? obj.estimates.find((e) => e.version === obj.currentEstimateVersion) || null
      : null;

  return {
    jobNumber: obj.jobNumber,
    fulfillmentMode: obj.fulfillmentMode || FULFILLMENT_MODES.WALK_IN,
    reportedProblem: obj.reportedProblem,
    ...(obj.physicalCondition ? { physicalCondition: obj.physicalCondition } : {}),
    ...(obj.receivedAccessories ? { receivedAccessories: obj.receivedAccessories } : {}),
    receivedAt: toIso(obj.receivedAt),
    lifecycleStatus: obj.lifecycleStatus,
    currentEstimate: mapEstimateDto(currentEstRaw),
    latestApproval: mapApprovalSnapshotDto(obj.latestApproval),
    ...(obj.testingSummary ? { testingSummary: obj.testingSummary } : {}),
    ...(optIso(obj.deliveredAt) ? { deliveredAt: optIso(obj.deliveredAt) } : {}),
    ...(optIso(obj.returnedWithoutRepairAt) ? { returnedWithoutRepairAt: optIso(obj.returnedWithoutRepairAt) } : {}),
    ...(optIso(obj.closedAt) ? { closedAt: optIso(obj.closedAt) } : {}),
    ...(includeFinancials
      ? {
          bill: mapBillDto(obj.bill),
          paymentSummary: obj.paymentSummary || {
            totalPaid: 0,
            totalAdvance: 0,
            totalRefunded: 0,
            balanceDue: 0,
            refundableCredit: 0,
          },
        }
      : {}),
    warranty: mapWarrantyDto(obj.warranty),
  };
}

function toPublicJobSheetDto(doc, payments = []) {
  const obj = toPlain(doc);
  const payload = {
    ...buildJobSheetBaseFields(obj),
    ...(obj.parentJobSheet?.jobNumber ? { parentJobNumber: obj.parentJobSheet.jobNumber } : {}),
    customerName: obj.customer?.name || 'Valued Customer',
    device: {
      deviceType: obj.device?.deviceType || 'OTHER',
      brand: obj.device?.brand || '',
      ...(obj.device?.model ? { model: obj.device.model } : {}),
      ...(obj.device?.serialOrImei ? { serialOrImei: obj.device.serialOrImei } : {}),
    },
    payments: Array.isArray(payments) ? payments.map(toPublicPaymentDto) : [],
  };
  return publicJobSheetDtoSchema.parse(payload);
}

module.exports = {
  toIso,
  optIso,
  toPlainDoc: toPlain,
  mapEstimateDto,
  mapApprovalSnapshotDto,
  toPublicPaymentDto,
  buildJobSheetBaseFields,
  toPublicJobSheetDto,
};
