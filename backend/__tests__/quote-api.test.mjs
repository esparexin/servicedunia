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
