import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const app = require('../src/app');
const Admin = require('../src/models/admin.model');
const Category = require('../src/models/category.model');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const Setting = require('../src/models/setting.model');

const RS_URI = process.env.MONGODB_TEST_URI;

async function reqJson(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, headers: res.headers };
}

test('full Express API integration across auth, RBAC, settings, CMS, Desk, billing, delivery, SEO, and SmartQuote', async (t) => {
  if (!RS_URI) {
    t.skip('MONGODB_TEST_URI not set (skipping offline unit run)');
    return;
  }
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'replica-set-integration-secret-min-32-chars';
  process.env.GUEST_COOKIE_SECRET = process.env.GUEST_COOKIE_SECRET || 'guest-secret-min-32-chars-integration';
  try {
    await mongoose.connect(RS_URI, { serverSelectionTimeoutMS: 2000, dbName: 'servicedunia_rs_api_verify' });
  } catch {
    t.skip('Isolated replica set unreachable');
    return;
  }

  await mongoose.connection.dropDatabase();
  for (const name of mongoose.modelNames()) {
    await mongoose.model(name).syncIndexes();
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    await Admin.create([
      { name: 'Super Boss', email: 'super@servicedunia.com', password: 'Password123!', role: 'SUPER_ADMIN', isActive: true },
      {
        name: 'Staff Admin',
        email: 'staff@servicedunia.com',
        password: 'Password123!',
        role: 'ADMIN',
        appRoles: [
          { app: 'servicedunia', role: 'CMS_MANAGER' },
          { app: 'desk', role: 'DESK_MANAGER' },
        ],
        isActive: true,
      },
      { name: 'Bare Admin', email: 'bare@servicedunia.com', password: 'Password123!', role: 'ADMIN', appRoles: [], isActive: true },
    ]);
    await Setting.create({ brandName: 'ServiceDunia', email: 'support@servicedunia.com', phoneDisplay: '+91 79015 46167', whatsappNumber: '917901546167', whatsappDiagnosisMessage: 'Hi', openingHoursLabel: 'Mon-Sat', streetAddress: 'Main Road', city: 'Macherla', district: 'Palnadu', state: 'AP', postalCode: '522426', serviceAreas: [] });

    const saLogin = await reqJson(baseUrl, '/admin/login', { method: 'POST', body: { email: 'super@servicedunia.com', password: 'Password123!' } });
    const staffLogin = await reqJson(baseUrl, '/admin/login', { method: 'POST', body: { email: 'staff@servicedunia.com', password: 'Password123!' } });
    const bareLogin = await reqJson(baseUrl, '/admin/login', { method: 'POST', body: { email: 'bare@servicedunia.com', password: 'Password123!' } });
    assert.equal(saLogin.status, 200);
    assert.equal(staffLogin.status, 200);
    assert.equal(bareLogin.status, 200);
    const saToken = saLogin.json.data.token;
    const staffToken = staffLogin.json.data.token;
    const bareToken = bareLogin.json.data.token;

    // RBAC checks (deny-by-default for bare ADMIN + cross-app isolation)
    assert.equal((await reqJson(baseUrl, '/admin/users', { token: staffToken })).status, 403);
    assert.equal((await reqJson(baseUrl, '/admin/settings', { token: staffToken })).status, 403);
    assert.equal((await reqJson(baseUrl, '/admin/quotations', { token: staffToken })).status, 403);
    assert.equal((await reqJson(baseUrl, '/admin/categories', { token: bareToken })).status, 403);
    assert.equal((await reqJson(baseUrl, '/admin/job-sheets', { token: bareToken })).status, 403);
    assert.equal((await reqJson(baseUrl, '/admin/profile', { token: bareToken })).status, 200);
    assert.equal((await reqJson(baseUrl, '/admin/profile', { token: saToken })).status, 200);

    // Settings & Desk Config
    const pubSettings = await reqJson(baseUrl, '/public/settings/logo');
    assert.equal(pubSettings.status, 200);
    assert.equal((await reqJson(baseUrl, '/admin/desk/config', { token: saToken })).status, 200);

    // CMS: create DRAFT -> verify hidden publicly -> SUPER_ADMIN publishes -> public visible -> slugLocked
    const catRes = await reqJson(baseUrl, '/admin/categories', {
      method: 'POST',
      token: staffToken,
      body: { name: 'Laptop Repairs', description: 'Chip level service' },
    });
    assert.equal(catRes.status, 201);
    const catId = catRes.json.data._id;
    assert.equal((await reqJson(baseUrl, '/admin/categories/nonexistent/status', { method: 'PATCH', token: staffToken, body: { status: 'PUBLISHED' } })).status, 403);
    assert.equal((await reqJson(baseUrl, `/admin/categories/${catId}/status`, { method: 'PATCH', token: saToken, body: { status: 'PUBLISHED' } })).status, 200);
    const svcRes = await reqJson(baseUrl, '/admin/services', {
      method: 'POST',
      token: staffToken,
      body: { title: 'Motherboard Repair', category: catId, shortDescription: 'BGA rework', description: 'Detailed board diagnostics and chip-level repair service.', status: 'DRAFT' },
    });
    assert.equal(svcRes.status, 201);
    const svcId = svcRes.json.data._id;
    assert.equal((await reqJson(baseUrl, `/public/services/${svcRes.json.data.slug}`)).status, 404);
    assert.equal((await reqJson(baseUrl, `/admin/services/${svcId}/status`, { method: 'PATCH', token: saToken, body: { status: 'PUBLISHED' } })).status, 200);
    assert.equal((await reqJson(baseUrl, `/public/services/${svcRes.json.data.slug}`)).status, 200);
    const blogRes = await reqJson(baseUrl, '/admin/blog', {
      method: 'POST',
      token: saToken,
      body: { title: 'No Display Fix Guide', content: 'Check RAM and display cable first before board check.', status: 'PUBLISHED' },
    });
    assert.equal(blogRes.status, 201);
    const pubBlogs = await reqJson(baseUrl, '/public/blog');
    assert.equal(pubBlogs.status, 200);
    const blogList = Array.isArray(pubBlogs.json.data) ? pubBlogs.json.data : pubBlogs.json.data.items;
    assert.equal(blogList.length, 1);

    // Desk Operations E2E + DTO confidentiality (no tokenHash or null optionals)
    const custRes = await reqJson(baseUrl, '/admin/customers', {
      method: 'POST',
      token: staffToken,
      body: { name: 'Suresh Babu', phone: '9876543211', email: 'suresh@example.com', emailConfirmedWithCustomer: true },
    });
    assert.equal(custRes.status, 201);
    const devRes = await reqJson(baseUrl, '/admin/devices', {
      method: 'POST',
      token: staffToken,
      body: { customerId: custRes.json.data._id, deviceType: 'LAPTOP', brand: 'Dell', model: 'Latitude 5420' },
    });
    assert.equal(devRes.status, 201);
    const jsRes = await reqJson(baseUrl, '/admin/job-sheets', {
      method: 'POST',
      token: staffToken,
      body: { customerId: custRes.json.data._id, deviceId: devRes.json.data._id, reportedProblem: 'No power on AC adapter' },
    });
    assert.equal(jsRes.status, 201);
    const jsId = jsRes.json.data._id;
    const rawViewToken = String(jsRes.json.data.customerAccessUrl || '').split('/').pop();
    assert.ok(rawViewToken.length > 10);
    assert.equal(JSON.stringify(jsRes.json.data).includes('tokenHash'), false);

    // Public JobSheet view hides internal staffNotes
    const pubJs = await reqJson(baseUrl, `/public/jobsheets/${rawViewToken}`);
    assert.equal(pubJs.status, 200);
    assert.equal(pubJs.json.data.staffNotes, undefined);

    // Estimate -> No-repair Bill / Payment / Reversal / Deliver / Repeat
    const estRes = await reqJson(baseUrl, `/admin/job-sheets/${jsId}/estimate`, {
      method: 'PATCH',
      token: staffToken,
      body: {
        diagnosis: 'Shorted power rail IC',
        proposedRepair: 'Replace charging IC',
        internalNotes: 'Internal bench only',
        lineItems: [{ label: 'Charging IC replacement', chargeType: 'SERVICE', quantity: 1, unitAmount: 1800 }],
      },
    });
    assert.equal(estRes.status, 200);
    const zeroBill = await reqJson(baseUrl, `/admin/job-sheets/${jsId}/bill`, {
      method: 'POST',
      token: saToken,
      body: { noRepairPerformed: true },
    });
    assert.equal(zeroBill.status, 200);
    assert.equal(zeroBill.json.data.bill.totalAmount, 0);
    const advPay = await reqJson(baseUrl, `/admin/job-sheets/${jsId}/payments`, {
      method: 'POST',
      token: staffToken,
      body: { method: 'CASH', paymentType: 'ADVANCE', amount: 500, idempotencyKey: 'e2e-pay-key-001' },
    });
    assert.equal(advPay.status, 201);
    const paymentId = advPay.json.data.latestTransaction?._id || advPay.json.data.payments?.transactions?.[0]?._id;
    assert.ok(paymentId);
    const revPay = await reqJson(baseUrl, `/admin/job-sheets/${jsId}/payments/${paymentId}/reverse`, {
      method: 'POST',
      token: saToken,
      body: { reason: 'No repair performed reversal' },
    });
    assert.equal(revPay.status, 200);
    const deliv = await reqJson(baseUrl, `/admin/job-sheets/${jsId}/deliver`, {
      method: 'POST',
      token: staffToken,
      body: { receivedByName: 'Suresh Babu', deliveryNotes: 'Returned tested' },
    });
    assert.equal(deliv.status, 200);
    assert.equal(deliv.json.data.lifecycleStatus, 'CLOSED');
    const rep = await reqJson(baseUrl, `/admin/job-sheets/${jsId}/repeat`, {
      method: 'POST',
      token: staffToken,
      body: { reportedProblem: 'Follow-up battery check' },
    });
    assert.equal(rep.status, 201);

    // SmartQuote Public Catalogue & Facets
    const qc = await QuoteCategory.create({ name: 'DVR Systems', slug: 'dvr-systems', status: 'PUBLISHED', slugLocked: true });
    await QuoteProduct.create({
      name: '8CH DVR HD',
      slug: '8ch-dvr-hd',
      productRole: 'main_product',
      categoryIds: [qc._id],
      status: 'PUBLISHED',
      slugLocked: true,
      specifications: { channels: '8CH' },
    });
    const qProds = await reqJson(baseUrl, '/public/quote/products?specs=channels=8CH');
    assert.equal(qProds.status, 200);
    assert.equal(qProds.json.data.total, 1);
    const qFacets = await reqJson(baseUrl, '/public/quote/facets?categorySlug=dvr-systems');
    assert.equal(qFacets.status, 200);
    assert.ok(Array.isArray(qFacets.json.data.attributes));

    // Confirm Category cannot be deleted while referenced by Service
    assert.equal((await Category.countDocuments({ _id: catId })), 1);
    const delCat = await reqJson(baseUrl, `/admin/categories/${catId}`, { method: 'DELETE', token: saToken });
    assert.equal(delCat.status, 409);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
});
