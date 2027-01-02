import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const {
  PRICING_DISCOUNT_TYPES,
  QUOTE_STATUS,
  publicQuoteProductSchema,
} = require('@servicedunia/contracts');
const {
  enforceGuestCsrf,
  parseCookies,
  signGuestCookieToken,
  verifyGuestCookieToken,
} = require('../src/middlewares/guestSession.middleware');
const { calculateQuotationLines, sumQuotedTotals } = require('../src/services/quote/quotePricing.service');
const { renderQuotationPdf } = require('../src/services/quote/quotePdf.service');
const { getImportTemplateCsv, parseCsvRecords } = require('../src/services/quote/quoteCsv.service');
const { toPublicQuoteProductDto, toGuestQuotationDetail } = require('../src/services/quote/quoteDto');

test('guest cookie HMAC signing, parsing, and CSRF origin checks reject tampering', () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-secret-key-min-32-characters-long';
  const raw = 'sample-guest-token-123';
  const signed = signGuestCookieToken(raw);
  assert.equal(verifyGuestCookieToken(signed), raw);
  assert.equal(verifyGuestCookieToken(`${raw}.tamperedSig`), null);
  assert.deepEqual(parseCookies(`sd_quote_guest=${encodeURIComponent(signed)}; foo=bar`), {
    sd_quote_guest: signed,
    foo: 'bar',
  });

  let blockedStatus = 0;
  enforceGuestCsrf(
    {
      method: 'POST',
      originalUrl: '/api/public/quote/enquiries',
      get: (h) => (h.toLowerCase() === 'origin' ? 'https://evil.example' : 'localhost:5000'),
      protocol: 'http',
    },
    {
      status: (s) => {
        blockedStatus = s;
        return { json: (body) => body };
      },
    },
    () => {
      throw new Error('next() should not run for disallowed cross-site origin');
    },
  );
  assert.equal(blockedStatus, 403);
});

test('public product and pending guest DTOs enforce strict pricing confidentiality', () => {
  const catId = new mongoose.Types.ObjectId();
  const brandId = new mongoose.Types.ObjectId();
  const dto = toPublicQuoteProductDto(
    {
      _id: new mongoose.Types.ObjectId(),
      slug: '4mp-dome-cam',
      name: '4MP Dome Cam',
      model: 'DS-2CD1143',
      description: 'Outdoor dome camera',
      unit: 'piece',
      mrpPaise: 500000,
      offerPricePaise: 420000,
      discountType: PRICING_DISCOUNT_TYPES.PERCENTAGE,
      discountValue: 10,
      brandId,
      categoryIds: [catId],
      variants: [{ _id: new mongoose.Types.ObjectId(), sku: 'CAM-4MP', mrpPaise: 550000, offerPricePaise: 450000 }],
      images: [{ url: 'https://cdn.example.com/cam.webp', altText: 'Dome cam', isPrimary: true }],
    },
    new Map([[String(catId), { _id: catId, name: 'CCTV Cameras', slug: 'cctv-cameras' }]]),
    new Map([[String(brandId), { _id: brandId, name: 'Hikvision', slug: 'hikvision' }]]),
  );
  const parsed = publicQuoteProductSchema.parse(dto);
  assert.equal('mrpPaise' in parsed, false);
  assert.equal('offerPricePaise' in parsed, false);

  const pendingGuest = toGuestQuotationDetail({
    _id: new mongoose.Types.ObjectId(),
    referenceNumber: 'QT-0001',
    customerName: 'Kiran',
    status: QUOTE_STATUS.SUBMITTED,
    revisionNumber: 0,
    subtotalPaise: 420000,
    discountTotalPaise: 0,
    grandTotalPaise: 420000,
    items: [],
  });
  assert.equal(pendingGuest.issuedDocument, null);
});

test('pricing calculation, CSV round-trip template, and PDF generation work deterministically', () => {
  const pid = new mongoose.Types.ObjectId();
  const vid = new mongoose.Types.ObjectId();
  const productMap = new Map([
    [
      String(pid),
      {
        _id: pid,
        name: 'PoE Switch',
        slug: 'poe-switch',
        unit: 'piece',
        mrpPaise: 600000,
        offerPricePaise: 500000,
        discountType: PRICING_DISCOUNT_TYPES.FIXED,
        discountValue: 50000,
        variants: [{ _id: vid, sku: 'POE-8', mrpPaise: 600000, offerPricePaise: 500000 }],
      },
    ],
  ]);
  const lines = calculateQuotationLines(
    [
      { itemType: 'catalogue', productId: String(pid), variantId: String(vid), quantity: 2 },
      { itemType: 'unlisted', productName: 'Custom Mast Pole', unit: 'piece', quantity: 1 },
    ],
    productMap,
  );
  assert.equal(lines[0].finalUnitPricePaise, 450000);
  assert.equal('requestedSpecs' in lines[0], false);
  assert.equal(lines[1].pricingStatus, 'price_awaited');
  assert.equal('requestedSpecs' in lines[1], false);
  assert.equal(sumQuotedTotals(lines).grandTotalPaise, 900000);

  const tpl = getImportTemplateCsv();
  assert.equal(parseCsvRecords(tpl).length, 1);

  const pdf = renderQuotationPdf({
    referenceNumber: 'QT-0099',
    status: QUOTE_STATUS.ISSUED,
    revisionNumber: 1,
    customerName: 'Asha',
    subtotalPaise: 450000,
    discountTotalPaise: 50000,
    grandTotalPaise: 450000,
    items: lines.map((l, idx) => ({ id: String(idx), ...l })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  assert.equal(pdf.subarray(0, 8).toString('utf8'), '%PDF-1.4');
});

test('listPublicQuoteBrands enforces isDeleted=false on distinct and validates via contract schema', async () => {
  const { publicQuoteBrandListResponseSchema } = require('@servicedunia/contracts');
  const QuoteProduct = require('../src/models/quoteProduct.model');
  const DeviceBrand = require('../src/models/deviceBrand.model');
  const { listPublicQuoteBrands } = require('../src/services/quote/quoteCataloguePublic.service');
  const origDistinct = QuoteProduct.distinct;
  const origFind = DeviceBrand.find;
  const bid = new mongoose.Types.ObjectId();
  let seenQuery = null;

  QuoteProduct.distinct = async (_field, query) => {
    seenQuery = query;
    return [bid];
  };
  DeviceBrand.find = () => ({
    sort: () => ({
      lean: async () => [{ _id: bid, name: 'CP Plus', slug: 'cp-plus' }],
    }),
  });

  const QuoteCategory = require('../src/models/quoteCategory.model');
  const origCatFind = QuoteCategory.find;
  const parentCatId = new mongoose.Types.ObjectId();
  QuoteCategory.find = () => ({
    sort: () => ({
      lean: async () => [{ _id: parentCatId, name: 'CCTV Cameras', slug: 'cctv-cameras', parentId: null, status: 'PUBLISHED' }],
    }),
  });
  try {
    const res = await listPublicQuoteBrands();
    assert.equal(seenQuery.status, 'PUBLISHED');
    assert.equal(seenQuery.isDeleted, false);
    assert.ok(seenQuery.categoryIds?.$in?.length > 0);
    assert.doesNotThrow(() => publicQuoteBrandListResponseSchema.parse(res));
    assert.equal(res.total, 1);
    assert.equal(res.items[0].slug, 'cp-plus');
  } finally {
    QuoteProduct.distinct = origDistinct;
    DeviceBrand.find = origFind;
    QuoteCategory.find = origCatFind;
  }
});

test('listPublicQuoteCategories excludes empty categories, computes unique subtree counts, and includes parent direct products', async () => {
  const QuoteCategory = require('../src/models/quoteCategory.model');
  const QuoteProduct = require('../src/models/quoteProduct.model');
  const { listPublicQuoteCategories } = require('../src/services/quote/quoteCataloguePublic.service');
  const origCatFind = QuoteCategory.find;
  const origProdFind = QuoteProduct.find;

  const rootAcc = new mongoose.Types.ObjectId();
  const childBnc = new mongoose.Types.ObjectId();
  const emptyRoot = new mongoose.Types.ObjectId();
  const draftChildParent = new mongoose.Types.ObjectId();
  const orphanChild = new mongoose.Types.ObjectId();
  const pDirect = new mongoose.Types.ObjectId();
  const pChild = new mongoose.Types.ObjectId();

  QuoteCategory.find = () => ({
    sort: () => ({
      lean: async () => [
        { _id: rootAcc, name: 'CCTV Accessories', slug: 'cctv-accessories', parentId: null, status: 'PUBLISHED' },
        { _id: childBnc, name: 'BNC Connectors', slug: 'bnc-connectors', parentId: rootAcc, status: 'PUBLISHED' },
        { _id: emptyRoot, name: 'Empty Root', slug: 'empty-root', parentId: null, status: 'PUBLISHED' },
        { _id: orphanChild, name: 'Orphan Child', slug: 'orphan-child', parentId: draftChildParent, status: 'PUBLISHED' },
      ],
    }),
  });
  QuoteProduct.find = () => ({
    select: () => ({
      lean: async () => [
        { _id: pDirect, categoryIds: [rootAcc] },
        { _id: pChild, categoryIds: [rootAcc, childBnc] },
      ],
    }),
  });

  try {
    const res = await listPublicQuoteCategories();
    assert.equal(res.total, 2);
    assert.deepEqual(
      res.items.map((c) => ({ slug: c.slug, productCount: c.productCount })),
      [
        { slug: 'cctv-accessories', productCount: 2 },
        { slug: 'bnc-connectors', productCount: 1 },
      ],
    );
  } finally {
    QuoteCategory.find = origCatFind;
    QuoteProduct.find = origProdFind;
  }
});

test('toPublicQuoteProductDto preserves optional updatedAt without fabrication and omits null optional fields', () => {
  const pid = new mongoose.Types.ObjectId();
  const withTime = toPublicQuoteProductDto(
    {
      _id: pid,
      slug: 'nvr-8ch',
      name: '8Ch NVR',
      mpn: null,
      barcode: '',
      gtin: undefined,
      unit: 'piece',
      updatedAt: new Date('2026-11-10T08:30:00.000Z'),
      variants: [{ _id: new mongoose.Types.ObjectId(), sku: null, model: null, mpn: null }],
      images: [],
    },
    new Map(),
    new Map(),
  );
  assert.equal(withTime.updatedAt, '2026-11-10T08:30:00.000Z');
  assert.equal('mpn' in withTime, false);
  assert.equal('barcode' in withTime, false);
  assert.equal('gtin' in withTime, false);
  assert.equal('mpn' in withTime.variants[0], false);

  const withoutTime = toPublicQuoteProductDto(
    { _id: pid, slug: 'nvr-8ch', name: '8Ch NVR', unit: 'piece', variants: [], images: [] },
    new Map(),
    new Map(),
  );
  assert.equal('updatedAt' in withoutTime, false);
});

test('SmartQuote audit, nested product edits, and CSV import trigger consolidated revalidation only for published items', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const readQuoteService = (name) =>
    fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/services/quote', name), 'utf-8');

  const dtoSrc = readQuoteService('quoteDto.js');
  assert.ok(dtoSrc.includes("'/quote', '/sitemap.xml', ...slugPath"));

  const nestedSrc = readQuoteService('quoteProductNested.service.js');
  assert.ok(nestedSrc.includes('saveAndRevalidateProduct') && nestedSrc.includes("'/sitemap.xml'"));

  const importSrc = readQuoteService('quoteImportCommit.service.js');
  assert.ok(importSrc.includes('triggerFrontendRevalidation') && importSrc.includes('revalSlugs.size > 0'));

  const QuoteProduct = require('../src/models/quoteProduct.model');
  const QuoteImportBatch = require('../src/models/quoteImportBatch.model');
  const QuoteImportRow = require('../src/models/quoteImportRow.model');
  const revalSvc = require('../src/services/revalidation.service');
  const { confirmProductImport } = require('../src/services/quote/quoteImportCommit.service');

  const origBatchFind = QuoteImportBatch.findById;
  const origRowFind = QuoteImportRow.find;
  const origProdFind = QuoteProduct.findById;
  const origEnv = process.env.NODE_ENV;
  const origSecret = process.env.REVALIDATION_SECRET;
  const origUrl = process.env.FRONTEND_REVALIDATE_URL;
  const origFetch = globalThis.fetch;

  const postedPayloads = [];
  process.env.NODE_ENV = 'development';
  process.env.REVALIDATION_SECRET = 'test-secret-123';
  process.env.FRONTEND_REVALIDATE_URL = 'http://localhost:3000/api/revalidate';
  globalThis.fetch = async (_url, init) => {
    postedPayloads.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  };

  const QuoteCategory = require('../src/models/quoteCategory.model');
  const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
  const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
  const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model');
  const origCatFind = QuoteCategory.find;
  const origCatExists = QuoteCategory.exists;
  const origTplFind = QuoteFormTemplate.find;
  const origAttrFind = QuoteMasterAttribute.find;
  const origUnitFind = QuoteMasterUnit.find;

  const chain = (val) => ({ select() { return this; }, sort() { return this; }, session() { return this; }, lean: async () => val });
  QuoteCategory.find = () => chain([]);
  QuoteCategory.exists = async () => true;
  QuoteFormTemplate.find = () => chain([]);
  QuoteMasterAttribute.find = () => chain([]);
  QuoteMasterUnit.find = () => chain([]);

  const bid = new mongoose.Types.ObjectId();
  const pubId = new mongoose.Types.ObjectId();
  const draftId = new mongoose.Types.ObjectId();
  QuoteImportBatch.findById = async () => ({
    _id: bid, mode: 'update_existing', status: 'previewed', totalRows: 2, appliedRows: 0, invalidRows: 0, save: async () => {},
  });
  QuoteImportRow.find = () => ({
    sort: async () => [
      { rowNumber: 1, productId: pubId, status: 'valid', rawData: { description: 'Updated spec' }, save: async () => {} },
      { rowNumber: 2, productId: draftId, status: 'valid', rawData: { description: 'Draft spec' }, save: async () => {} },
    ],
  });
  QuoteProduct.findById = (id) => ({
    session: async () =>
      String(id) === String(pubId)
        ? { _id: pubId, slug: 'pub-cam', status: 'PUBLISHED', categoryIds: [], specifications: {}, images: [], save: async () => {} }
        : { _id: draftId, slug: 'draft-cam', status: 'DRAFT', categoryIds: [], specifications: {}, images: [], save: async () => {} },
  });

  try {
    const res = await confirmProductImport(String(bid), { id: 'sa1', role: 'SUPER_ADMIN' });
    assert.equal(res.appliedRows, 2);
    assert.equal(postedPayloads.length, 1, 'Import must emit one consolidated revalidation request');
    assert.deepEqual(postedPayloads[0].paths, ['/quote', '/sitemap.xml', '/quote/pub-cam']);
  } finally {
    QuoteCategory.find = origCatFind;
    QuoteCategory.exists = origCatExists;
    QuoteFormTemplate.find = origTplFind;
    QuoteMasterAttribute.find = origAttrFind;
    QuoteMasterUnit.find = origUnitFind;
    QuoteImportBatch.findById = origBatchFind;
    QuoteImportRow.find = origRowFind;
    QuoteProduct.findById = origProdFind;
    globalThis.fetch = origFetch;
    process.env.NODE_ENV = origEnv;
    if (origSecret === undefined) delete process.env.REVALIDATION_SECRET;
    else process.env.REVALIDATION_SECRET = origSecret;
    if (origUrl === undefined) delete process.env.FRONTEND_REVALIDATE_URL;
    else process.env.FRONTEND_REVALIDATE_URL = origUrl;
    assert.ok(typeof revalSvc.triggerFrontendRevalidation === 'function');
  }
});
