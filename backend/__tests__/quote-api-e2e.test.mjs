import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const app = require('../src/app');
const { exportProductsToCsv } = require('../src/services/quote/quoteCsv.service');
const Admin = require('../src/models/admin.model');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const Quotation = require('../src/models/quotation.model');
const QuoteGuestSession = require('../src/models/quoteGuestSession.model');
const QuoteImportBatch = require('../src/models/quoteImportBatch.model');
const QuoteImportRow = require('../src/models/quoteImportRow.model');
const PublicationAuditLog = require('../src/models/publicationAuditLog.model');
const Sequence = require('../src/models/sequence.model');
const Setting = require('../src/models/setting.model');

const TEST_MONGO_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/servicedunia_quote_api_test';

async function canConnectLocalMongo() {
  try {
    await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 800 });
    return true;
  } catch {
    return false;
  }
}

test('quote API end-to-end flow against isolated local MongoDB when reachable', async (t) => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-secret-key-min-32-characters-long';
  const connected = await canConnectLocalMongo();
  if (!connected) {
    t.skip('Local MongoDB socket blocked or stopped in offline sandbox');
    return;
  }
  await mongoose.connection.dropDatabase();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    await Admin.create({ email: 'super@test.local', password: 'SuperAdminPassword!123', role: 'SUPER_ADMIN', isActive: true });
    await Setting.create({ brandName: 'ServiceDunia', quoteAutoIssue: false, quoteResponseTimeframe: '24 hours' });

    const loginRes = await fetch(`${baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'super@test.local', password: 'SuperAdminPassword!123' }),
    });
    const token = (await loginRes.json()).data.token;
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    const catRes = await fetch(`${baseUrl}/admin/quote/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'CCTV Cameras', slug: 'cctv-cameras', status: 'PUBLISHED' }),
    });
    assert.equal(catRes.status, 201);
    const catId = (await catRes.json()).data.id;

    const prodRes = await fetch(`${baseUrl}/admin/quote/products`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: '2MP IP Bullet Camera',
        slug: '2mp-ip-bullet-camera',
        categoryIds: [catId],
        mrpPaise: 300000,
        offerPricePaise: 250000,
        discountType: 'none',
        discountValue: 0,
        status: 'PUBLISHED',
        images: [{ url: 'https://cdn.example.com/bullet.webp', altText: 'Bullet cam', isPrimary: true }],
      }),
    });
    assert.equal(prodRes.status, 201);
    const prodId = (await prodRes.json()).data.id;

    const pubRes = await fetch(`${baseUrl}/public/quote/products?categorySlug=cctv-cameras`);
    const pubJson = await pubRes.json();
    assert.equal(pubRes.status, 200, JSON.stringify(pubJson));
    const pubList = pubJson.data;
    assert.equal(pubList.total, 1);
    assert.equal('offerPricePaise' in pubList.items[0], false);

    const enqRes = await fetch(`${baseUrl}/public/quote/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Ramesh',
        customerPhone: '9876543210',
        items: [
          { itemType: 'catalogue', productId: prodId, quantity: 2 },
          { itemType: 'unlisted', productName: 'BNC Pin Pack', quantity: 1 },
        ],
      }),
    });
    assert.equal(enqRes.status, 201);
    const cookieHeader = enqRes.headers.get('set-cookie').split(';')[0];
    const enqId = (await enqRes.json()).data.id;

    const guestPending = await (
      await fetch(`${baseUrl}/public/quote/guest/quotations`, { headers: { Cookie: cookieHeader } })
    ).json();
    assert.equal(guestPending.data.quotations[0].issuedDocument, null);

    const adminDetail = (
      await (await fetch(`${baseUrl}/admin/quotations/${enqId}`, { headers: authHeaders })).json()
    ).data;
    const catItem = adminDetail.items.find((i) => i.itemType === 'catalogue');
    const unlistedItem = adminDetail.items.find((i) => i.itemType === 'unlisted');

    const immutRes = await fetch(`${baseUrl}/admin/quotations/${enqId}/items`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ items: [{ itemId: catItem.id, action: 'quote', offerPricePaise: 100000 }] }),
    });
    assert.equal(immutRes.status, 409);

    const resolveRes = await fetch(`${baseUrl}/admin/quotations/${enqId}/items`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        items: [{ itemId: unlistedItem.id, action: 'quote', mrpPaise: 25000, offerPricePaise: 20000 }],
      }),
    });
    assert.equal(resolveRes.status, 200);
    const resolved = (await resolveRes.json()).data;
    assert.equal(resolved.status, 'issued');
    assert.equal(resolved.revisionNumber, 1);
    assert.equal(resolved.grandTotalPaise, 520000);

    const metricsRes = await fetch(`${baseUrl}/admin/quotations/metrics`, { headers: authHeaders });
    const metricsJson = await metricsRes.json();
    assert.equal(metricsJson.data.totalRequestsReceived, 1);
    assert.equal(metricsJson.data.totalQuotationsGenerated, 1);
    assert.equal(metricsJson.data.totalQuotationValuePaise, 520000);

    const pdfRes = await fetch(`${baseUrl}/public/quote/guest/quotations/${enqId}/pdf`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(pdfRes.status, 200);
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 8).toString('utf8'), '%PDF-1.4');

    const csvOut = await exportProductsToCsv({});
    assert.match(csvOut, /2mp-ip-bullet-camera/);
    assert.equal((await QuoteCategory.countDocuments()) >= 1, true);
    assert.equal((await QuoteProduct.countDocuments()) >= 1, true);
    assert.equal((await Quotation.countDocuments()) >= 1, true);
    assert.equal((await QuoteGuestSession.countDocuments()) >= 1, true);
    assert.equal((await PublicationAuditLog.countDocuments()) >= 2, true);
    assert.equal((await Sequence.countDocuments()) >= 1, true);
    assert.equal(await QuoteImportBatch.countDocuments(), 0);
    assert.equal(await QuoteImportRow.countDocuments(), 0);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server.close();
  }
});
