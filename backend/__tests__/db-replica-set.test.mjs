import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const { hashToken } = require('../src/utils/tokens');
const { runInTransaction } = require('../src/config/db');
const Blog = require('../src/models/blog.model');
const Category = require('../src/models/category.model');
const Customer = require('../src/models/customer.model');
const Device = require('../src/models/device.model');
const DeviceBrand = require('../src/models/deviceBrand.model');
const JobSheet = require('../src/models/jobSheet.model');
const NotificationLog = require('../src/models/notificationLog.model');
const PaymentTransaction = require('../src/models/paymentTransaction.model');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const RepairApprovalRequest = require('../src/models/repairApprovalRequest.model');
const Service = require('../src/models/service.model');
const billingService = require('../src/services/billing.service');
const approvalService = require('../src/services/approval.service');
const categoryService = require('../src/services/category.service');
const customerService = require('../src/services/customer.service');
const { assertNoSlugConflict } = require('../src/services/slug.service');
const { syncDatabaseIndexes } = require('../src/scripts/syncDatabaseIndexes');
const { backfillSlugLocks } = require('../src/scripts/backfillSlugLocks');

const RS_URI = process.env.MONGODB_TEST_URI;

async function connectReplicaSetOrSkip(t) {
  if (!RS_URI) {
    t.skip('MONGODB_TEST_URI not set (skipping offline unit run)');
    return false;
  }
  try {
    await mongoose.connect(RS_URI, { serverSelectionTimeoutMS: 2000, dbName: 'servicedunia_rs_tx_verify' });
    return true;
  } catch {
    t.skip('Isolated replica set unreachable');
    return false;
  }
}

test('replica-set: transactions roll back cleanly, enforce partial unique + soft-delete + delete guards, and match IXSCAN explain plans', async (t) => {
  if (!(await connectReplicaSetOrSkip(t))) return;
  try {
    await mongoose.connection.dropDatabase();
    await syncDatabaseIndexes({
      apply: true,
      confirmApply: true,
      connect: async () => {},
      disconnect: async () => {},
    });

    const indexDiff = await syncDatabaseIndexes({
      apply: false,
      connect: async () => {},
      disconnect: async () => {},
    });
    assert.ok(
      indexDiff.models.every((m) => m.toCreate.length === 0 && m.toDrop.length === 0),
      JSON.stringify(indexDiff),
    );

    // 1. Fail-loud check when disconnected in production
    const prevEnv = process.env.NODE_ENV;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 0, writable: true, configurable: true });
    process.env.NODE_ENV = 'production';
    try {
      await assert.rejects(() => runInTransaction(async () => {}), /Database connection is required/);
    } finally {
      process.env.NODE_ENV = prevEnv;
      delete mongoose.connection.readyState;
    }

    // 2. Customer partial uniqueness + soft-delete re-registration + attachSoftDelete queries
    const cust = await customerService.createCustomer({
      name: 'Ravi Kumar',
      phone: '9876543210',
      email: 'ravi@example.com',
      address: 'Main Road',
      city: 'Macherla',
    });
    await assert.rejects(
      () => Customer.create({ name: 'Dup', phone: '9876543210', normalizedPhone: '9876543210', email: 'ravi2@example.com' }),
      /duplicate key|E11000/i,
    );

    const viewToken = `view_${crypto.randomBytes(16).toString('hex')}`;
    const approveToken = `app_${crypto.randomBytes(16).toString('hex')}`;
    const dev = await Device.create({ customer: cust.id, deviceType: 'LAPTOP', brand: 'Dell', model: 'Latitude' });
    const js = await JobSheet.create({
      jobNumber: 'JS-0001',
      customer: cust.id,
      device: dev._id,
      reportedProblem: 'No video',
      lifecycleStatus: 'AWAITING_APPROVAL',
      currentEstimateVersion: 1,
      currentEstimateTotal: 2500,
      contactRevisionSnapshot: 1,
      access: { tokenHash: hashToken(viewToken), issuedAt: new Date(), expiresAt: new Date(Date.now() + 86400000) },
      bill: { finalizedAt: new Date(), billNumber: 'BILL-0001', nonGstNotice: 'Non-GST Bill', status: 'FINALIZED', lineItems: [], subtotal: 2500, discountAmount: 0, totalAmount: 2500 },
    });
    const reqDoc = await RepairApprovalRequest.create({
      jobSheet: js._id,
      customer: cust.id,
      estimateVersion: 1,
      estimateTotal: 2500,
      contactRevision: 1,
      approveTokenHash: hashToken(approveToken),
      rejectTokenHash: hashToken('rej_tok'),
      requestedBy: new mongoose.Types.ObjectId(),
      expiresAt: new Date(Date.now() + 86400000),
    });

    // 3. Atomic transaction rollback on concurrent JobSheet mutation during confirmApprovalDecision
    const origFindOneAndUpdate = JobSheet.findOneAndUpdate;
    JobSheet.findOneAndUpdate = () => ({ populate() { return this; }, exec: async () => null, then(fn) { return Promise.resolve(null).then(fn); } });
    await assert.rejects(
      () => approvalService.confirmApprovalDecision(viewToken, { decision: 'APPROVED', approvalToken: approveToken }),
      (err) => err.status === 409,
    );
    JobSheet.findOneAndUpdate = origFindOneAndUpdate;
    const reqAfterRollback = await RepairApprovalRequest.findById(reqDoc._id).lean();
    assert.equal(reqAfterRollback.status, 'PENDING');
    assert.equal(reqAfterRollback.actionable, true);

    // 4. Atomic payment reversal rollback when syncJobSheetFinancials fails mid-transaction
    const payTx = await PaymentTransaction.create({
      receiptNumber: 'RCPT-9999',
      jobSheet: js._id,
      customer: cust.id,
      billNumber: 'BILL-0001',
      kind: 'FULL',
      method: 'CASH',
      amount: 2500,
      signedAmount: 2500,
      status: 'RECORDED',
      recordedBy: new mongoose.Types.ObjectId(),
    });
    const origFind = PaymentTransaction.find;
    PaymentTransaction.find = () => ({
      session() { return this; },
      sort() { return Promise.reject(new Error('Simulated ledger failure')); },
    });
    await assert.rejects(
      () => billingService.reversePayment(js._id, payTx._id, { reason: 'mistake' }, { _id: new mongoose.Types.ObjectId(), role: 'SUPER_ADMIN' }),
      /Simulated ledger failure/,
    );
    PaymentTransaction.find = origFind;
    const txAfterRollback = await PaymentTransaction.findById(payTx._id).lean();
    assert.equal(txAfterRollback.status, 'RECORDED');
    assert.equal(await PaymentTransaction.countDocuments({ jobSheet: js._id }), 1);

    // 5. Customer updateCustomer atomically updates customer + revokes jobSheet token + supersedes approval
    await customerService.updateCustomer(cust.id, { phone: '9988776655' }, new mongoose.Types.ObjectId());
    const [jsAfterCust, reqAfterCust] = await Promise.all([
      JobSheet.findById(js._id).lean(),
      RepairApprovalRequest.findById(reqDoc._id).lean(),
    ]);
    assert.equal(Boolean(jsAfterCust.access.revokedAt), true);
    assert.equal(reqAfterCust.status, 'SUPERSEDED');

    // Soft-delete excludes docs from find/count/aggregate but allows re-registration & reserves slug
    await Customer.updateOne({ _id: cust.id }, { $set: { isDeleted: true, deletedAt: new Date() } });
    assert.equal(await Customer.countDocuments({ _id: cust.id }), 0);
    assert.equal((await Customer.aggregate([{ $match: { _id: new mongoose.Types.ObjectId(cust.id) } }])).length, 0);
    assert.equal(await Customer.countDocuments({ _id: cust.id, isDeleted: true }), 1);
    const reReg = await customerService.createCustomer({ name: 'Ravi New', phone: '9988776655', email: 'ravi@example.com' });
    assert.notEqual(reReg.id, cust.id);

    // 6. Referential delete guard & soft-deleted slug reservation + backfillSlugLocks
    const cat = await Category.create({ name: 'Security', slug: 'security', description: 'CCTV', status: 'PUBLISHED', slugLocked: false });
    const svc = await Service.create({
      title: 'DVR Fix',
      slug: 'dvr-fix',
      category: cat._id,
      status: 'PUBLISHED',
      seo: { metaTitle: 'DVR Fix Service', metaDescription: 'Expert DVR motherboard repair' },
      isDeleted: true,
      slugLocked: false,
    });
    await assert.rejects(() => categoryService.delete(cat._id, { role: 'SUPER_ADMIN' }), (e) => e.status === 409);
    await assert.rejects(() => assertNoSlugConflict({ Model: Service, slug: 'dvr-fix' }), (e) => e.status === 409);
    await Category.updateOne({ _id: cat._id }, { $unset: { slugLocked: '' } });
    const backfillDry = await backfillSlugLocks({ apply: false, connect: async () => {}, disconnect: async () => {} });
    assert.equal(backfillDry.collections.Category.pendingCount, 1);
    await backfillSlugLocks({ apply: true, confirmApply: true, connect: async () => {}, disconnect: async () => {} });
    assert.equal((await Category.findById(cat._id).lean()).slugLocked, true);
    assert.equal(svc.slug, 'dvr-fix');

    // 7. EXPLAIN plans across core queries verify IXSCAN (no COLLSCAN)
    await Blog.create({ title: 'Guide 1', slug: 'guide-1', content: 'Body text here', status: 'PUBLISHED', slugLocked: true, contentType: 'blog' });
    await DeviceBrand.create({ name: 'Hikvision', slug: 'hikvision', deviceTypes: ['CCTV'], publicStatus: 'PUBLISHED', slugLocked: true });
    await NotificationLog.create({ jobSheet: js._id, customer: cust.id, recipientMasked: 'r***@example.com', channel: 'EMAIL', templateKey: 'JOB_SHEET_CONFIRMATION', status: 'ACCEPTED_BY_PROVIDER' });
    const qCat = await QuoteCategory.create({ name: 'Cameras', slug: 'cameras', status: 'PUBLISHED', slugLocked: true });
    await QuoteProduct.create({ name: 'Cam 2MP', slug: 'cam-2mp', productRole: 'main_product', categoryIds: [qCat._id], status: 'PUBLISHED', slugLocked: true, specifications: { resolution: '2MP' } });

    const plans = await Promise.all([
      Category.find({ status: 'PUBLISHED' }).sort({ sortOrder: 1, name: 1 }).explain('executionStats'),
      Service.find({ status: 'PUBLISHED', category: cat._id }).explain('executionStats'),
      Blog.find({ status: 'PUBLISHED', contentType: 'blog' }).sort({ createdAt: -1 }).explain('executionStats'),
      JobSheet.findOne({ 'access.tokenHash': hashToken(viewToken) }).explain('executionStats'),
      PaymentTransaction.find({ jobSheet: js._id }).sort({ recordedAt: -1 }).explain('executionStats'),
      NotificationLog.find({ jobSheet: js._id }).sort({ sentAt: -1 }).explain('executionStats'),
      QuoteProduct.find({ status: 'PUBLISHED', categoryIds: qCat._id, 'specifications.resolution': { $in: ['2MP'] } }).sort({ name: 1 }).explain('executionStats'),
      DeviceBrand.find({ publicStatus: 'PUBLISHED', navVisible: true }).sort({ name: 1 }).explain('executionStats'),
    ]);
    for (const [idx, exp] of plans.entries()) {
      const text = JSON.stringify(exp.queryPlanner?.winningPlan || {});
      assert.ok(text.includes('IXSCAN'), `Expected IXSCAN for query #${idx}, got: ${text}`);
      assert.ok(!text.includes('"COLLSCAN"'), `Unexpected COLLSCAN for query #${idx}: ${text}`);
    }
  } finally {
    await mongoose.disconnect();
  }
});
