import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const JobSheet = require('../src/models/jobSheet.model.js');
const PaymentTransaction = require('../src/models/paymentTransaction.model.js');
const NotificationLog = require('../src/models/notificationLog.model.js');
const msg91Provider = require('../src/providers/msg91.provider.js');
const notificationService = require('../src/services/notification.service.js');
const lifecycleService = require('../src/services/lifecycle.service.js');
const { getOperationsConfig } = require('../src/config/operations.js');
const { buildTemplateVariables } = require('../src/templates/notifications.js');

test('msg91Provider handles unconfigured env, provider acceptance, and HTTP failure cleanly', async () => {
  const prevKey = process.env.MSG91_AUTH_KEY;
  const prevDomain = process.env.MSG91_EMAIL_DOMAIN;
  const prevFrom = process.env.MSG91_EMAIL_FROM_ADDRESS;
  delete process.env.MSG91_AUTH_KEY;
  delete process.env.MSG91_EMAIL_DOMAIN;
  delete process.env.MSG91_EMAIL_FROM_ADDRESS;

  try {
    const unconfigured = await msg91Provider.sendEmail({ toEmail: 'a@b.com', toName: 'Ravi', templateId: 'tpl1', variables: {} });
    assert.equal(unconfigured.accepted, false);

    process.env.MSG91_AUTH_KEY = 'test-auth-key';
    process.env.MSG91_EMAIL_DOMAIN = 'servicedunia.com';
    process.env.MSG91_EMAIL_FROM_ADDRESS = 'support@servicedunia.com';

    const okRes = await msg91Provider.sendEmail({
      toEmail: 'cust@example.com',
      toName: 'Ravi',
      templateId: 'tpl1',
      variables: { job_number: 'SD-JS-1' },
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ status: 'success', data: { unique_id: 'msg-123' } }) }),
    });
    assert.equal(okRes.accepted, true);
    assert.equal(okRes.providerMessageId, 'msg-123');

    const failRes = await msg91Provider.sendEmail({
      toEmail: 'cust@example.com',
      toName: 'Ravi',
      templateId: 'tpl1',
      variables: {},
      fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({ message: 'Provider outage' }) }),
    });
    assert.equal(failRes.accepted, false);
    assert.equal(failRes.errorSummary, 'Provider outage');
  } finally {
    if (prevKey === undefined) delete process.env.MSG91_AUTH_KEY;
    else process.env.MSG91_AUTH_KEY = prevKey;
    if (prevDomain === undefined) delete process.env.MSG91_EMAIL_DOMAIN;
    else process.env.MSG91_EMAIL_DOMAIN = prevDomain;
    if (prevFrom === undefined) delete process.env.MSG91_EMAIL_FROM_ADDRESS;
    else process.env.MSG91_EMAIL_FROM_ADDRESS = prevFrom;
  }
});

test('notificationService rejects disabled WHATSAPP channel cleanly and strips internal notes in templates', async () => {
  const origLogCreate = NotificationLog.create;
  let logged = null;
  NotificationLog.create = async (payload) => {
    logged = payload;
    return payload;
  };

  try {
    const res = await notificationService.dispatchNotification({
      jobSheet: { _id: 'js1', jobNumber: 'SD-JS-2612-0001', internalNotes: 'SECRET_COST_100', reportedProblem: 'Fan noise' },
      customer: { _id: 'cust1', name: 'Ravi', email: 'ravi@example.com' },
      templateKey: 'JOB_SHEET_CONFIRMATION',
      channel: 'WHATSAPP',
    });
    assert.equal(res.status, 'DISABLED');
    assert.equal(logged.recipientMasked, 'ra***@example.com');

    const vars = buildTemplateVariables({
      templateKey: 'REPAIR_APPROVAL_REQUEST',
      jobSheet: {
        jobNumber: 'SD-JS-2612-0001',
        currentEstimateVersion: 1,
        internalNotes: 'SECRET_COST_100',
        estimates: [{ version: 1, diagnosis: 'Fan seized', proposedRepair: 'Replace fan', totalEstimatedAmount: 1400 }],
      },
      customer: { name: 'Ravi' },
      viewUrl: 'https://www.servicedunia.com/jobsheet/v',
      approveUrl: 'https://www.servicedunia.com/jobsheet/v?decision=approve&token=a',
      rejectUrl: 'https://www.servicedunia.com/jobsheet/v?decision=reject&token=r',
    });
    assert.equal(JSON.stringify(vars).includes('SECRET_COST_100'), false);
    assert.equal(vars.total_amount, 'INR 1400.00');

    const prevOrigin = process.env.PUBLIC_APP_ORIGIN;
    try {
      delete process.env.PUBLIC_APP_ORIGIN;
      assert.equal(getOperationsConfig().publicOrigin, 'https://www.servicedunia.com');
      process.env.PUBLIC_APP_ORIGIN = 'https://servicedunia.com/';
      assert.equal(getOperationsConfig().publicOrigin, 'https://www.servicedunia.com');
    } finally {
      if (prevOrigin === undefined) delete process.env.PUBLIC_APP_ORIGIN;
      else process.env.PUBLIC_APP_ORIGIN = prevOrigin;
    }
  } finally {
    NotificationLog.create = origLogCreate;
  }
});

test('lifecycleService blocks starting IN_REPAIR without APPROVED status and sets 90d expiry on closure', async () => {
  const origFindById = JobSheet.findById;

  const doc = {
    _id: 'js1',
    lifecycleStatus: 'AWAITING_APPROVAL',
    currentEstimateVersion: 1,
    latestApproval: { status: 'PENDING', estimateVersion: 1 },
    access: { tokenHash: 'h', expiresAt: null },
    save: async () => doc,
  };
  doc.populate = () => doc;
  JobSheet.findById = () => doc;

  try {
    await assert.rejects(
      () => lifecycleService.updateLifecycleStatus('js1', { lifecycleStatus: 'IN_REPAIR' }),
      { status: 409 },
    );

    doc.select = () => ({ populate: () => ({ populate: async () => doc }) });
    await lifecycleService.returnDeviceWithoutRepair('js1', { reason: 'Customer declined', closeImmediately: true });
    assert.equal(doc.lifecycleStatus, 'CLOSED');
    assert.ok(doc.closedAt instanceof Date);
    assert.ok(doc.access.expiresAt instanceof Date);
    assert.ok(doc.access.expiresAt.getTime() > doc.closedAt.getTime());
  } finally {
    JobSheet.findById = origFindById;
  }
});

test('lifecycleService blocks delivery when balanceDue > 0 and starts 90d expiry when settled', async () => {
  const origFindById = JobSheet.findById;
  const origTxFind = PaymentTransaction.find;
  const origLogCreate = NotificationLog.create;

  const doc = {
    _id: 'js1',
    jobNumber: 'JS-0009',
    customer: { _id: 'c1', name: 'Meera', email: 'meera@example.com' },
    device: { deviceType: 'LAPTOP', brand: 'HP', model: 'Pavilion' },
    lifecycleStatus: 'READY_FOR_DELIVERY',
    latestApproval: { status: 'APPROVED', estimateVersion: 1 },
    bill: { billNumber: 'BILL-0009', totalAmount: 1500, status: 'FINALIZED' },
    warranty: { applicable: true, durationDays: 90, startsAt: null, expiresAt: null },
    access: { tokenHash: 'h', expiresAt: null },
    save: async () => doc,
  };
  doc.populate = () => doc;
  doc.select = () => ({ populate: () => ({ populate: async () => doc }) });
  JobSheet.findById = () => doc;
  NotificationLog.create = async (p) => ({ _id: 'n1', ...p });

  let settled = false;
  PaymentTransaction.find = async () =>
    settled
      ? [{ kind: 'FULL', method: 'UPI', amount: 1500, signedAmount: 1500, status: 'RECORDED' }]
      : [{ kind: 'ADVANCE', method: 'CASH', amount: 500, signedAmount: 500, status: 'RECORDED' }];

  try {
    await assert.rejects(() => lifecycleService.deliverAndCloseJobSheet('js1', { receivedByName: 'Meera' }), { status: 409 });

    settled = true;
    await lifecycleService.deliverAndCloseJobSheet('js1', { receivedByName: 'Meera' });
    assert.equal(doc.lifecycleStatus, 'CLOSED');
    assert.ok(doc.deliveredAt instanceof Date);
    assert.ok(doc.closedAt instanceof Date);
    assert.ok(doc.access.expiresAt instanceof Date);
    assert.ok(doc.warranty.expiresAt instanceof Date);
  } finally {
    JobSheet.findById = origFindById;
    PaymentTransaction.find = origTxFind;
    NotificationLog.create = origLogCreate;
  }
});
