import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import http from 'node:http';
import { createRequire } from 'node:module';
import express from 'express';
import jwt from 'jsonwebtoken';

const require = createRequire(import.meta.url);
const app = require('../src/app');
const adminRoutes = require('../src/routes/admin.routes');
const { assertRouterRbacCoverage, collectUnprotectedAdminRoutes, denyUndeclaredAccess } = require('../src/middlewares/auth.middleware');
const { APPS, APP_ROLES, ROLES } = require('../src/constants');
const Admin = require('../src/models/admin.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const JobSheet = require('../src/models/jobSheet.model');
const PaymentTransaction = require('../src/models/paymentTransaction.model');
const ApprovalRequest = require('../src/models/repairApprovalRequest.model');
const NotificationLog = require('../src/models/notificationLog.model');
const Booking = require('../src/models/booking.model');
const Service = require('../src/models/service.model');
const Blog = require('../src/models/blog.model');
const { mapAdminJobSheetDto } = require('../src/mappers/operations.mapper');

const SECRET = 'test-rbac-secret-min-32-chars-value';

function sign(id) {
  return jwt.sign({ id, tv: 0 }, SECRET, { expiresIn: '1h' });
}

test('all /api/admin routes declare explicit RBAC guards and undeclared runtime routes fail closed with 403', async () => {
  assert.deepEqual(collectUnprotectedAdminRoutes(adminRoutes, '/api/admin'), []);
  assert.throws(() => {
    const r = express.Router();
    r.get('/unguarded', (_req, res) => res.json({ ok: true }));
    assertRouterRbacCoverage(r, '/api/admin');
  }, /Deny-by-default RBAC violation/);

  const unflaggedReq = { method: 'GET', originalUrl: '/api/admin/unguarded', admin: { role: ROLES.SUPER_ADMIN } };
  let statusCode = 200;
  let body = null;
  const res = {
    status(c) { statusCode = c; return this; },
    json(p) { body = p; return this; },
  };
  denyUndeclaredAccess(unflaggedReq, res, () => { throw new Error('Should not reach next()'); });
  assert.equal(statusCode, 403);
  assert.equal(body.code, 'FORBIDDEN');
});

test('HTTP RBAC enforcement blocks bare ADMIN, enforces cross-app isolation, and redacts field-level DTOs', async () => {
  const prevJwt = process.env.JWT_SECRET;
  process.env.JWT_SECRET = SECRET;
  const users = new Map([
    ['bare', { _id: 'bare', id: 'bare', email: 'bare@sd.test', role: ROLES.ADMIN, appRoles: [], isActive: true, tokenVersion: 0 }],
    ['cms', { _id: 'cms', id: 'cms', email: 'cms@sd.test', role: ROLES.ADMIN, appRoles: [{ app: APPS.SERVICEDUNIA, role: APP_ROLES.CMS_MANAGER }], isActive: true, tokenVersion: 0 }],
    ['tech', { _id: 'tech', id: 'tech', email: 'tech@sd.test', role: ROLES.ADMIN, appRoles: [{ app: APPS.DESK, role: APP_ROLES.DESK_TECHNICIAN }], isActive: true, tokenVersion: 0 }],
    ['qed', { _id: 'qed', id: 'qed', email: 'qed@sd.test', role: ROLES.ADMIN, appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_EDITOR }], isActive: true, tokenVersion: 0 }],
    ['qop', { _id: 'qop', id: 'qop', email: 'qop@sd.test', role: ROLES.ADMIN, appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_OPERATOR }], isActive: true, tokenVersion: 0 }],
    ['sa', { _id: 'sa', id: 'sa', email: 'sa@sd.test', role: ROLES.SUPER_ADMIN, appRoles: [], isActive: true, tokenVersion: 0 }],
  ]);

  const origFindById = Admin.findById;
  const origQpFind = QuoteProduct.find;
  const origQpCount = QuoteProduct.countDocuments;
  const origQpById = QuoteProduct.findById;
  const origJsFindById = JobSheet.findById;
  const origPayFind = PaymentTransaction.find;
  const origAppFind = ApprovalRequest.find;
  const origNotifFind = NotificationLog.find;
  const origSvcCount = Service.countDocuments;
  const origBlogCount = Blog.countDocuments;
  const origBookCount = Booking.countDocuments;
  const origBookAgg = Booking.aggregate;

  const sampleProduct = {
    _id: '650000000000000000000101',
    brandId: null,
    categoryIds: [],
    name: '2MP Dome Camera',
    slug: '2mp-dome-camera',
    productRole: 'main_product',
    model: 'DS-2CE',
    unit: 'piece',
    status: 'DRAFT',
    mrpPaise: 250000,
    offerPricePaise: 199000,
    discountType: 'none',
    discountValue: 0,
    variants: [{ _id: '650000000000000000000102', sku: 'CAM-1', model: 'DS-2CE', options: {}, mrpPaise: 250000, offerPricePaise: 199000, discountType: 'none', discountValue: 0, createdAt: new Date(), updatedAt: new Date() }],
    images: [],
    relationships: [],
    specifications: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const sampleJob = {
    _id: '650000000000000000000201',
    jobNumber: 'JS-0001',
    customer: { _id: '650000000000000000000202', name: 'Ravi', phone: '+91 98765 43210', email: 'ravi@example.com', createdAt: new Date() },
    device: { _id: '650000000000000000000203', customer: '650000000000000000000202', deviceType: 'LAPTOP', brand: 'Dell', createdAt: new Date() },
    reportedProblem: 'No power',
    staffNotes: 'Secret staff intake note',
    internalNotes: 'Bench diagnosis note',
    receivedAt: new Date(),
    lifecycleStatus: 'DIAGNOSIS',
    currentEstimateVersion: 0,
    estimates: [],
    expenses: [{ _id: '650000000000000000000204', partDescription: 'DC Jack', quantity: 1, actualPurchaseCost: 350 }],
    bill: { billNumber: 'BILL-0001', nonGstNotice: 'Non-GST', status: 'FINALIZED', lineItems: [], subtotal: 1000, discountAmount: 0, totalAmount: 1000, finalizedAt: new Date() },
    paymentSummary: { totalPaid: 500, totalAdvance: 500, totalRefunded: 0, balanceDue: 500, refundableCredit: 0 },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  Admin.findById = (id) => {
    const doc = users.get(String(id)) || null;
    const chain = { select: async () => doc, then: (res, rej) => Promise.resolve(doc).then(res, rej) };
    return chain;
  };
  QuoteProduct.find = () => ({ sort: () => ({ skip: () => ({ limit: () => ({ lean: async () => [sampleProduct] }) }) }) });
  QuoteProduct.countDocuments = async () => 1;
  QuoteProduct.findById = (id) => (String(id) === sampleProduct._id ? { ...sampleProduct, lean: async () => sampleProduct } : { lean: async () => null });
  JobSheet.findById = () => {
    const chain = { select: () => chain, populate: () => chain, then: (r, j) => Promise.resolve(sampleJob).then(r, j) };
    return chain;
  };
  PaymentTransaction.find = () => ({ sort: async () => [] });
  ApprovalRequest.find = () => ({ select: () => ({ sort: async () => [] }), sort: async () => [] });
  NotificationLog.find = () => ({ sort: () => ({ limit: async () => [] }) });
  Service.countDocuments = async () => 5;
  Blog.countDocuments = async () => 8;
  Booking.countDocuments = async () => 2;
  Booking.aggregate = async () => [];

  const dispatch = (path, { method = 'GET', userId = 'sa', body } = {}) =>
    new Promise((resolve, reject) => {
      const socket = new PassThrough();
      const req = new http.IncomingMessage(socket);
      req.method = method;
      req.url = `/api${path}`;
      const rawBody = body !== undefined ? JSON.stringify(body) : '';
      req.headers = {
        authorization: `Bearer ${sign(userId)}`,
        ...(body !== undefined ? { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(rawBody)) } : {}),
      };
      if (rawBody) req.push(rawBody);
      req.push(null);

      const res = new http.ServerResponse(req);
      const chunks = [];
      res.assignSocket(socket);
      const origWrite = res.write.bind(res);
      const origEnd = res.end.bind(res);
      res.write = (chunk, enc, cb) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, enc));
        return origWrite(chunk, enc, cb);
      };
      res.end = (chunk, enc, cb) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, enc));
        const text = Buffer.concat(chunks).toString('utf8');
        const idx = text.indexOf('\r\n\r\n');
        const rawJson = idx >= 0 ? text.slice(idx + 4) : text;
        let json = {};
        try { json = rawJson ? JSON.parse(rawJson) : {}; } catch { json = {}; }
        resolve({ status: res.statusCode, json });
        return origEnd(chunk, enc, cb);
      };
      app(req, res, reject);
    });
  const call = dispatch;

  try {
    // 1. Bare ADMIN blocked everywhere except /profile & /logout
    assert.equal((await call('/admin/profile', { userId: 'bare' })).status, 200);
    assert.equal((await call('/admin/services', { userId: 'bare' })).status, 403);
    assert.equal((await call('/admin/job-sheets', { userId: 'bare' })).status, 403);
    assert.equal((await call('/admin/quote/products', { userId: 'bare' })).status, 403);
    assert.equal((await call('/admin/settings', { userId: 'bare' })).status, 403);

    // 2. Cross-app isolation + inquiry deletion & settings restricted to SUPER_ADMIN
    assert.equal((await call('/admin/dashboard/stats', { userId: 'cms' })).status, 200);
    const cmsStats = await call('/admin/dashboard/stats', { userId: 'cms' });
    assert.equal(cmsStats.json.data.totalServices, 5);
    assert.equal('totalJobSheets' in cmsStats.json.data, false);
    assert.equal((await call('/admin/job-sheets', { userId: 'cms' })).status, 403);
    assert.equal((await call('/admin/quote/products', { userId: 'cms' })).status, 403);
    assert.equal((await call('/admin/bookings/650000000000000000000001', { method: 'DELETE', userId: 'cms' })).status, 403);
    assert.equal((await call('/admin/settings', { userId: 'cms' })).status, 403);

    // 3. Desk Technician field-level redaction (sees notes/expenses, never billing/payments)
    const techJs = await call(`/admin/job-sheets/${sampleJob._id}`, { userId: 'tech' });
    assert.equal(techJs.status, 200);
    assert.equal(techJs.json.data.staffNotes, 'Secret staff intake note');
    assert.equal(techJs.json.data.expenses.length, 1);
    assert.equal(techJs.json.data.bill, undefined);
    assert.equal(techJs.json.data.paymentSummary, undefined);
    assert.equal((await call(`/admin/job-sheets/${sampleJob._id}/bill`, { method: 'POST', userId: 'tech', body: {} })).status, 403);

    // Desk Operator sees billing, redacts expenses
    const opDto = mapAdminJobSheetDto(sampleJob, {}, { role: ROLES.ADMIN, appRoles: [{ app: APPS.DESK, role: APP_ROLES.DESK_OPERATOR }] });
    assert.equal(opDto.bill?.billNumber, 'BILL-0001');
    assert.equal(opDto.expenses, undefined);

    // 4. Quote Editor vs Quote Operator pricing read/write separation & Master Data/Imports SUPER_ADMIN lock
    const qedList = await call('/admin/quote/products', { userId: 'qed' });
    assert.equal(qedList.status, 200);
    assert.equal(qedList.json.data.items[0].mrpPaise, undefined);
    assert.equal(qedList.json.data.items[0].offerPricePaise, undefined);
    const qedDetail = await call(`/admin/quote/products/${sampleProduct._id}`, { userId: 'qed' });
    assert.equal(qedDetail.status, 200);
    assert.equal(qedDetail.json.data.effectivePricing, undefined);
    assert.equal(qedDetail.json.data.variants[0].offerPricePaise, undefined);
    assert.equal((await call(`/admin/quote/products/${sampleProduct._id}`, { method: 'PUT', userId: 'qed', body: { offerPricePaise: 99000 } })).status, 403);
    assert.equal((await call('/admin/quotations', { userId: 'qed' })).status, 403);

    const qopList = await call('/admin/quote/products', { userId: 'qop' });
    assert.equal(qopList.status, 200);
    assert.equal(qopList.json.data.items[0].offerPricePaise, 199000);
    assert.equal((await call(`/admin/quote/products/${sampleProduct._id}`, { method: 'PUT', userId: 'qop', body: { offerPricePaise: 99000 } })).status, 403);
    assert.equal((await call('/admin/quote/master-data/units', { method: 'POST', userId: 'qop', body: { name: 'Box', slug: 'box', symbol: 'bx' } })).status, 403);
    assert.equal((await call('/admin/quote/exports/products', { userId: 'qop' })).status, 403);
  } finally {
    process.env.JWT_SECRET = prevJwt;
    Admin.findById = origFindById;
    QuoteProduct.find = origQpFind;
    QuoteProduct.countDocuments = origQpCount;
    QuoteProduct.findById = origQpById;
    JobSheet.findById = origJsFindById;
    PaymentTransaction.find = origPayFind;
    ApprovalRequest.find = origAppFind;
    NotificationLog.find = origNotifFind;
    Service.countDocuments = origSvcCount;
    Blog.countDocuments = origBlogCount;
    Booking.countDocuments = origBookCount;
    Booking.aggregate = origBookAgg;
  }
});
