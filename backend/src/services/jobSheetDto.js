const { APPROVAL_STATUS, FULFILLMENT_MODES } = require('../constants');

function toPublicPaymentDto(tx) {
  const obj = typeof tx.toObject === 'function' ? tx.toObject() : tx;
  return {
    _id: String(obj._id),
    receiptNumber: obj.receiptNumber,
    kind: obj.kind,
    method: obj.method,
    amount: obj.amount,
    signedAmount: obj.signedAmount,
    status: obj.status,
    referenceNumber: obj.referenceNumber || '',
    notes: obj.notes || '',
    recordedAt: obj.recordedAt,
  };
}

function toPublicJobSheetDto(doc, payments = []) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const currentEstimate =
    Array.isArray(obj.estimates) && obj.currentEstimateVersion > 0
      ? obj.estimates.find((e) => e.version === obj.currentEstimateVersion) || null
      : null;

  return {
    jobNumber: obj.jobNumber,
    parentJobNumber: obj.parentJobSheet?.jobNumber || undefined,
    customerName: obj.customer?.name || 'Valued Customer',
    device: {
      deviceType: obj.device?.deviceType || 'OTHER',
      brand: obj.device?.brand || '',
      model: obj.device?.model || '',
      serialOrImei: obj.device?.serialOrImei || '',
    },
    fulfillmentMode: obj.fulfillmentMode || FULFILLMENT_MODES.WALK_IN,
    reportedProblem: obj.reportedProblem,
    physicalCondition: obj.physicalCondition || '',
    receivedAccessories: obj.receivedAccessories || '',
    receivedAt: obj.receivedAt,
    lifecycleStatus: obj.lifecycleStatus,
    currentEstimate,
    latestApproval: obj.latestApproval || { status: APPROVAL_STATUS.NOT_REQUESTED },
    testingSummary: obj.testingSummary || '',
    deliveredAt: obj.deliveredAt || undefined,
    returnedWithoutRepairAt: obj.returnedWithoutRepairAt || undefined,
    closedAt: obj.closedAt || undefined,
    bill: obj.bill
      ? {
          billNumber: obj.bill.billNumber,
          nonGstNotice: obj.bill.nonGstNotice,
          status: obj.bill.status,
          estimateVersion: obj.bill.estimateVersion,
          lineItems: obj.bill.lineItems || [],
          subtotal: obj.bill.subtotal,
          discountAmount: obj.bill.discountAmount || 0,
          totalAmount: obj.bill.totalAmount,
          notes: obj.bill.notes || '',
          finalizedAt: obj.bill.finalizedAt,
        }
      : null,
    paymentSummary: obj.paymentSummary || {
      totalPaid: 0,
      totalAdvance: 0,
      totalRefunded: 0,
      balanceDue: 0,
      refundableCredit: 0,
    },
    payments: Array.isArray(payments) ? payments.map(toPublicPaymentDto) : [],
    warranty: obj.warranty?.applicable ? obj.warranty : null,
  };
}

module.exports = {
  toPublicPaymentDto,
  toPublicJobSheetDto,
};
