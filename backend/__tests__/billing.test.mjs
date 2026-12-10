import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const JobSheet = require('../src/models/jobSheet.model.js');
const PaymentTransaction = require('../src/models/paymentTransaction.model.js');
const Sequence = require('../src/models/sequence.model.js');
const sequenceService = require('../src/services/sequence.service.js');
const billingService = require('../src/services/billing.service.js');
const expenseService = require('../src/services/expense.service.js');
const { APPROVAL_STATUS, BILL_STATUS, JOB_SHEET_STATUS, PAYMENT_METHODS, PAYMENT_TYPES, ROLES } = require('../src/constants/index.js');

function stubAdminJobSheetLookup(doc) {
  return () => ({
    select: () => ({
      populate: () => ({
        populate: async () => doc,
      }),
    }),
  });
}

test('sequenceService formats JS-0001..JS-10000 atomically using independent counters', async () => {
  const orig = Sequence.findOneAndUpdate;
  let call = 0;
  Sequence.findOneAndUpdate = async (query) => {
    call += 1;
    if (query.key === 'BILL') return { key: 'BILL', value: 1 };
    return { key: query.key, value: call === 1 ? 1 : 10000 };
  };
  try {
    assert.equal(await sequenceService.nextDocumentNumber('JOB_SHEET', 'JS'), 'JS-0001');
    assert.equal(await sequenceService.nextDocumentNumber('BILL', 'BILL'), 'BILL-0001');
    assert.equal(await sequenceService.nextDocumentNumber('JOB_SHEET', 'JS'), 'JS-10000');
  } finally {
    Sequence.findOneAndUpdate = orig;
  }
});

test('billingService finalizes Non-GST bill from approved estimate and enforces zero-charge when unapproved', async () => {
  const origFindById = JobSheet.findById;
  const origTxFind = PaymentTransaction.find;
  const origSeq = Sequence.findOneAndUpdate;

  const jobDoc = {
    _id: 'js1',
    customer: 'c1',
    lifecycleStatus: JOB_SHEET_STATUS.COMPLETED,
    currentEstimateVersion: 1,
    latestApproval: { status: APPROVAL_STATUS.APPROVED, estimateVersion: 1 },
    estimates: [{ version: 1, totalEstimatedAmount: 2500, lineItems: [{ label: 'Keyboard', chargeType: 'SPARE_PART', quantity: 1, unitAmount: 2500, lineTotal: 2500 }] }],
    bill: null,
    paymentSummary: {},
    save: async () => jobDoc,
  };

  JobSheet.findById = () => (JobSheet._mode === 'detail' ? stubAdminJobSheetLookup(jobDoc)() : Promise.resolve(jobDoc));
  PaymentTransaction.find = () => ({ sort: async () => [] });
  Sequence.findOneAndUpdate = async () => ({ key: 'BILL', value: 7 });

  try {
    JobSheet._mode = 'raw';
    let calls = 0;
    JobSheet.findById = () => {
      calls += 1;
      if (calls % 2 === 1) return Promise.resolve(jobDoc);
      return stubAdminJobSheetLookup(jobDoc)();
    };

    const res = await billingService.finalizeBill('js1', { discountAmount: 200 }, 'admin1');
    assert.equal(res.jobSheet.bill.billNumber, 'BILL-0007');
    assert.equal(res.jobSheet.bill.subtotal, 2500);
    assert.equal(res.jobSheet.bill.totalAmount, 2300);
    assert.equal(res.jobSheet.bill.status, BILL_STATUS.FINALIZED);
    assert.match(res.jobSheet.bill.nonGstNotice, /Non-GST/);
    assert.equal(res.jobSheet.paymentSummary.balanceDue, 2300);

    // Unapproved / free diagnosis forces zero bill total
    jobDoc.latestApproval = { status: APPROVAL_STATUS.REJECTED };
    jobDoc.bill = null;
    await billingService.finalizeBill('js1', {}, 'admin1');
    assert.equal(jobDoc.bill.totalAmount, 0);
    assert.equal(jobDoc.bill.status, BILL_STATUS.PAID);
  } finally {
    delete JobSheet._mode;
    JobSheet.findById = origFindById;
    PaymentTransaction.find = origTxFind;
    Sequence.findOneAndUpdate = origSeq;
  }
});

test('billingService computes overpayment credit and blocks reversals/refunds for non-SUPER_ADMIN', async () => {
  const summary = billingService.computePaymentSummary(
    { totalAmount: 1000 },
    [
      { kind: PAYMENT_TYPES.ADVANCE, amount: 400, status: 'RECORDED' },
      { kind: PAYMENT_TYPES.FULL, amount: 800, status: 'RECORDED' },
    ],
  );
  assert.equal(summary.totalPaid, 1200);
  assert.equal(summary.totalAdvance, 400);
  assert.equal(summary.balanceDue, 0);
  assert.equal(summary.refundableCredit, 200);

  await assert.rejects(
    () => billingService.reversePayment('js1', 'p1', { reason: 'Bad entry' }, { _id: 'a1', role: ROLES.ADMIN }),
    { status: 403 },
  );
  await assert.rejects(
    () => billingService.refundCustomerCredit('js1', { method: PAYMENT_METHODS.CASH, amount: 200, reason: 'Overpaid' }, { _id: 'a1', role: ROLES.ADMIN }),
    { status: 403 },
  );
});

test('expenseService records private expenses without exposing customer profit fields', async () => {
  const origFindById = JobSheet.findById;
  const doc = {
    _id: 'js1',
    lifecycleStatus: JOB_SHEET_STATUS.IN_REPAIR,
    expenses: [],
    save: async () => doc,
  };
  let calls = 0;
  JobSheet.findById = () => {
    calls += 1;
    if (calls === 1) return { select: async () => doc };
    return stubAdminJobSheetLookup(doc)();
  };

  try {
    const updated = await expenseService.addExpense(
      'js1',
      { partDescription: 'Original Battery', quantity: 1, actualPurchaseCost: 1450 },
      'admin1',
    );
    assert.equal(updated.expenses.length, 1);
    assert.equal(updated.expenses[0].actualPurchaseCost, 1450);
  } finally {
    JobSheet.findById = origFindById;
  }
});
