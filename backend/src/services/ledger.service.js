const PaymentTransaction = require('../models/paymentTransaction.model');
const { BILL_STATUS, NON_GST_NOTICE, PAYMENT_RECORD_STATUS, PAYMENT_TYPES } = require('../constants');

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function computePaymentSummary(bill, transactions = []) {
  let grossPayments = 0;
  let totalReversals = 0;
  let totalAdvance = 0;
  let totalRefunded = 0;

  for (const tx of transactions) {
    if (tx.kind === PAYMENT_TYPES.REVERSAL) {
      totalReversals = round2(totalReversals + Math.abs(tx.amount || 0));
      continue;
    }
    if (tx.kind === PAYMENT_TYPES.CREDIT_REFUND) {
      totalRefunded = round2(totalRefunded + Math.abs(tx.amount || 0));
      continue;
    }
    grossPayments = round2(grossPayments + Math.abs(tx.amount || 0));
    if (tx.kind === PAYMENT_TYPES.ADVANCE && tx.status !== PAYMENT_RECORD_STATUS.REVERSED) {
      totalAdvance = round2(totalAdvance + Math.abs(tx.amount || 0));
    }
  }

  const totalPaid = Math.max(0, round2(grossPayments - totalReversals));
  const netCollected = round2(totalPaid - totalRefunded);
  const billTotal = bill ? round2(bill.totalAmount || 0) : null;
  const balanceDue = billTotal === null ? 0 : Math.max(0, round2(billTotal - netCollected));
  const refundableCredit = billTotal === null ? 0 : Math.max(0, round2(netCollected - billTotal));

  return { totalPaid, totalAdvance, totalRefunded, balanceDue, refundableCredit };
}

async function syncJobSheetFinancials(jobSheet, session = null) {
  let query = PaymentTransaction.find({ jobSheet: jobSheet._id });
  if (session && typeof query?.session === 'function') query = query.session(session);
  const payments = await query.sort({ recordedAt: -1 });
  const summary = computePaymentSummary(jobSheet.bill, payments);
  jobSheet.paymentSummary = summary;
  if (jobSheet.bill) {
    jobSheet.bill.status = summary.balanceDue === 0 ? BILL_STATUS.PAID : BILL_STATUS.FINALIZED;
  }
  await jobSheet.save(session ? { session } : undefined);
  return payments;
}

module.exports = {
  NON_GST_NOTICE,
  round2,
  computePaymentSummary,
  syncJobSheetFinancials,
};
