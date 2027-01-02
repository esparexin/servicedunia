const JobSheet = require('../models/jobSheet.model');
const PaymentTransaction = require('../models/paymentTransaction.model');
const { createInSession, runInTransaction, withSession } = require('../config/db');
const { getOperationsConfig } = require('../config/operations');
const {
  APPROVAL_STATUS, APPS, AUDIT_ACTION_TYPES, BILL_STATUS, JOB_SHEET_STATUS,
  PAYMENT_METHODS, PAYMENT_RECORD_STATUS, PAYMENT_TYPES, ROLES,
} = require('../constants');
const { recordAuditEvent } = require('./audit.service');
const { nextDocumentNumber } = require('./sequence.service');
const { getAdminJobSheetById } = require('./jobSheet.service');
const { NON_GST_NOTICE, round2, computePaymentSummary, syncJobSheetFinancials } = require('./ledger.service');

async function finalizeBill(jobSheetId, input = {}, adminId) {
  const { billPrefix } = getOperationsConfig();
  const payments = await runInTransaction(async (session) => {
    const jobSheet = await withSession(JobSheet.findById(jobSheetId), session);
    if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
    if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
      throw Object.assign(new Error('Closed Job Sheet bill cannot be modified'), { status: 409 });
    }

    const isFreeNoRepair =
      Boolean(input.noRepairPerformed) ||
      jobSheet.lifecycleStatus === JOB_SHEET_STATUS.RETURNED_WITHOUT_REPAIR ||
      jobSheet.latestApproval?.status !== APPROVAL_STATUS.APPROVED;

    let lineItems = [];
    let subtotal = 0;
    let discountAmount = 0;
    let totalAmount = 0;
    let estimateVersion;

    if (!isFreeNoRepair) {
      const targetVersion = jobSheet.latestApproval?.estimateVersion || jobSheet.currentEstimateVersion;
      const estimate = (jobSheet.estimates || []).find((e) => e.version === targetVersion);
      if (!estimate) throw Object.assign(new Error('Approved repair estimate not found'), { status: 409 });
      lineItems = estimate.lineItems || [];
      subtotal = round2(estimate.totalEstimatedAmount);
      discountAmount = round2(input.discountAmount || 0);
      if (discountAmount > subtotal) {
        throw Object.assign(new Error('Discount cannot exceed approved subtotal'), { status: 400 });
      }
      totalAmount = round2(subtotal - discountAmount);
      estimateVersion = estimate.version;
    }

    const billNumber = jobSheet.bill?.billNumber || (await nextDocumentNumber('BILL', billPrefix, session));
    jobSheet.bill = {
      billNumber,
      nonGstNotice: NON_GST_NOTICE,
      status: BILL_STATUS.FINALIZED,
      estimateVersion,
      lineItems,
      subtotal,
      discountAmount,
      totalAmount,
      notes: input.notes || '',
      finalizedBy: adminId,
      finalizedAt: new Date(),
    };

    return await syncJobSheetFinancials(jobSheet, session);
  });
  return { jobSheet: await getAdminJobSheetById(jobSheetId), payments };
}

async function recordPayment(jobSheetId, input, adminId) {
  const { receiptPrefix } = getOperationsConfig();
  const { transaction, payments } = await runInTransaction(async (session) => {
    const jobSheet = await withSession(JobSheet.findById(jobSheetId), session);
    if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
    if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
      throw Object.assign(new Error('Cannot record payment on a closed Job Sheet'), { status: 409 });
    }

    if (input.idempotencyKey) {
      const existing = await withSession(
        PaymentTransaction.findOne({ jobSheet: jobSheet._id, idempotencyKey: input.idempotencyKey }),
        session,
      );
      if (existing) {
        return { transaction: existing, payments: await syncJobSheetFinancials(jobSheet, session) };
      }
    }

    if (input.method === PAYMENT_METHODS.UPI && input.referenceNumber) {
      const dupUpi = await withSession(
        PaymentTransaction.findOne({
          jobSheet: jobSheet._id,
          method: PAYMENT_METHODS.UPI,
          referenceNumber: input.referenceNumber,
          status: PAYMENT_RECORD_STATUS.RECORDED,
        }),
        session,
      );
      if (dupUpi) throw Object.assign(new Error('Duplicate UPI reference number for this Job Sheet'), { status: 409 });
    }

    const receiptNumber = await nextDocumentNumber('RECEIPT', receiptPrefix, session);
    const amount = round2(input.amount);
    const tx = await createInSession(
      PaymentTransaction,
      {
        receiptNumber,
        jobSheet: jobSheet._id,
        customer: jobSheet.customer,
        billNumber: jobSheet.bill?.billNumber || '',
        kind: input.paymentType,
        method: input.method,
        amount,
        signedAmount: amount,
        status: PAYMENT_RECORD_STATUS.RECORDED,
        referenceNumber: input.referenceNumber || '',
        notes: input.notes || '',
        idempotencyKey: input.idempotencyKey || undefined,
        recordedBy: adminId,
        recordedAt: new Date(),
      },
      session,
    );
    return { transaction: tx, payments: await syncJobSheetFinancials(jobSheet, session) };
  });
  return { jobSheet: await getAdminJobSheetById(jobSheetId), transaction, payments };
}

async function reversePayment(jobSheetId, paymentId, input, admin) {
  if (admin?.role !== ROLES.SUPER_ADMIN) {
    throw Object.assign(new Error('Only Super Admin may reverse a recorded payment'), { status: 403 });
  }
  const { receiptPrefix } = getOperationsConfig();
  const { transaction, payments } = await runInTransaction(async (session) => {
    const jobSheet = await withSession(JobSheet.findById(jobSheetId), session);
    if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
    const original = await withSession(PaymentTransaction.findOne({ _id: paymentId, jobSheet: jobSheet._id }), session);
    if (!original) throw Object.assign(new Error('Payment transaction not found'), { status: 404 });
    if (original.status === PAYMENT_RECORD_STATUS.REVERSED) {
      throw Object.assign(new Error('Payment transaction has already been reversed'), { status: 409 });
    }
    if (original.kind === PAYMENT_TYPES.REVERSAL || original.kind === PAYMENT_TYPES.CREDIT_REFUND) {
      throw Object.assign(new Error('Reversal and refund entries cannot be reversed'), { status: 400 });
    }

    const receiptNumber = await nextDocumentNumber('RECEIPT', receiptPrefix, session);
    original.status = PAYMENT_RECORD_STATUS.REVERSED;
    await original.save(session ? { session } : undefined);

    const reversal = await createInSession(
      PaymentTransaction,
      {
        receiptNumber,
        jobSheet: jobSheet._id,
        customer: jobSheet.customer,
        billNumber: jobSheet.bill?.billNumber || original.billNumber || '',
        kind: PAYMENT_TYPES.REVERSAL,
        method: original.method,
        amount: original.amount,
        signedAmount: -Math.abs(original.amount),
        status: PAYMENT_RECORD_STATUS.RECORDED,
        reason: input.reason,
        reversedTransactionId: original._id,
        recordedBy: admin._id,
        recordedAt: new Date(),
      },
      session,
    );
    await recordAuditEvent({
      actor: admin, app: APPS.DESK, action: AUDIT_ACTION_TYPES.BILLING_REVERSE,
      resourceType: 'PaymentTransaction', resourceId: String(original._id),
      summary: `Reversed payment ${original.receiptNumber} (${reversal.receiptNumber})`,
      metadata: { jobSheetId: String(jobSheet._id), amount: original.amount, reason: input.reason },
    }, { strict: true, session });
    return { transaction: reversal, payments: await syncJobSheetFinancials(jobSheet, session) };
  });
  return { jobSheet: await getAdminJobSheetById(jobSheetId), transaction, payments };
}

async function refundCustomerCredit(jobSheetId, input, admin) {
  if (admin?.role !== ROLES.SUPER_ADMIN) {
    throw Object.assign(new Error('Only Super Admin may refund customer credit'), { status: 403 });
  }
  const { receiptPrefix } = getOperationsConfig();
  const { transaction, payments } = await runInTransaction(async (session) => {
    const jobSheet = await withSession(JobSheet.findById(jobSheetId), session);
    if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });

    if (input.idempotencyKey) {
      const existing = await withSession(
        PaymentTransaction.findOne({ jobSheet: jobSheet._id, idempotencyKey: input.idempotencyKey }),
        session,
      );
      if (existing) return { transaction: existing, payments: await syncJobSheetFinancials(jobSheet, session) };
    }

    const existingPayments = await withSession(PaymentTransaction.find({ jobSheet: jobSheet._id }), session);
    const currentSummary = computePaymentSummary(jobSheet.bill, existingPayments);
    const amount = round2(input.amount);
    if (currentSummary.refundableCredit <= 0 || amount > currentSummary.refundableCredit) {
      throw Object.assign(
        new Error(`Refund amount exceeds available refundable credit (₹${currentSummary.refundableCredit.toFixed(2)})`),
        { status: 409 },
      );
    }

    const receiptNumber = await nextDocumentNumber('RECEIPT', receiptPrefix, session);
    const refundTx = await createInSession(
      PaymentTransaction,
      {
        receiptNumber,
        jobSheet: jobSheet._id,
        customer: jobSheet.customer,
        billNumber: jobSheet.bill?.billNumber || '',
        kind: PAYMENT_TYPES.CREDIT_REFUND,
        method: input.method,
        amount,
        signedAmount: -amount,
        status: PAYMENT_RECORD_STATUS.RECORDED,
        referenceNumber: input.referenceNumber || '',
        reason: input.reason,
        idempotencyKey: input.idempotencyKey || undefined,
        recordedBy: admin._id,
        recordedAt: new Date(),
      },
      session,
    );
    await recordAuditEvent({
      actor: admin, app: APPS.DESK, action: AUDIT_ACTION_TYPES.BILLING_CREDIT_REFUND,
      resourceType: 'PaymentTransaction', resourceId: String(refundTx._id),
      summary: `Refunded customer credit (${refundTx.receiptNumber})`,
      metadata: { jobSheetId: String(jobSheet._id), amount, method: input.method, reason: input.reason },
    }, { strict: true, session });
    return { transaction: refundTx, payments: await syncJobSheetFinancials(jobSheet, session) };
  });
  return { jobSheet: await getAdminJobSheetById(jobSheetId), transaction, payments };
}

module.exports = {
  NON_GST_NOTICE,
  computePaymentSummary,
  finalizeBill,
  recordPayment,
  reversePayment,
  refundCustomerCredit,
};
