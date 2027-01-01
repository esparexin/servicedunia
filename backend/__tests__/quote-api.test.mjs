import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const {
  PRICING_DISCOUNT_TYPES,
  QUOTE_STATUS,
  adminQuoteProductDetailResponseSchema,
  adminQuotationDetailSchema,
  masterAttributeDtoSchema,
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
const {
  toAdminQuoteProductDetail,
  toAdminQuotationDetail,
  toGuestQuotationDetail,
  toPublicQuoteProductDto,
} = require('../src/services/quote/quoteDto');
const { toMasterAttributeDto } = require('../src/services/quote/quoteMasterDto');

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
  assert.equal(lines[1].pricingStatus, 'price_awaited');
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

test('DTO mappers strip null optional fields and strictly validate via Zod contracts', () => {
  const pid = new mongoose.Types.ObjectId();
  const relTarget = new mongoose.Types.ObjectId();
  const bid = new mongoose.Types.ObjectId();
  const adminProduct = toAdminQuoteProductDetail(
    {
      _id: pid,
      brandId: bid,
      templateId: null,
      name: 'NVR 8Ch',
      slug: 'nvr-8ch',
      productRole: null,
      model: null,
      mpn: null,
      barcode: null,
      gtin: null,
      unit: 'piece',
      status: 'PUBLISHED',
      mrpPaise: 500000,
      offerPricePaise: 450000,
      discountType: PRICING_DISCOUNT_TYPES.NONE,
      discountValue: 0,
      variants: [{ _id: new mongoose.Types.ObjectId(), sku: null, mpn: null, barcode: null, gtin: null }],
      images: [],
      relationships: [{ _id: new mongoose.Types.ObjectId(), targetProductId: relTarget, relationshipType: 'compatible' }],
    },
    new Map(),
    new Map([[String(bid), { _id: bid, name: 'Hikvision', slug: 'hikvision' }]]),
  );
  assert.equal('mpn' in adminProduct, false);
  assert.equal('templateId' in adminProduct, false);
  assert.equal('productRole' in adminProduct, false);
  assert.equal('aliases' in adminProduct.brand, false);
  assert.equal('targetProductName' in adminProduct.relationships[0], false);
  assert.doesNotThrow(() => adminQuoteProductDetailResponseSchema.parse(adminProduct));

  const attr = toMasterAttributeDto({
    _id: new mongoose.Types.ObjectId(),
    name: 'Resolution',
    slug: 'resolution',
    valueType: 'text',
    minValue: null,
    maxValue: null,
    stepValue: null,
    validationRegex: null,
    displayGroup: null,
  });
  assert.equal('minValue' in attr, false);
  assert.equal('displayGroup' in attr, false);
  assert.doesNotThrow(() => masterAttributeDtoSchema.parse(attr));

  const qDto = toAdminQuotationDetail({
    _id: new mongoose.Types.ObjectId(),
    referenceNumber: 'QT-0009',
    customerName: 'Ravi',
    status: QUOTE_STATUS.SUBMITTED,
    subtotalPaise: 0,
    discountTotalPaise: 0,
    grandTotalPaise: 0,
    expectedResponseText: null,
    customerAddress: null,
    companySnapshot: null,
    items: [],
  });
  assert.equal('expectedResponseText' in qDto, false);
  assert.equal('customerAddress' in qDto, false);
  assert.doesNotThrow(() => adminQuotationDetailSchema.parse(qDto));
});
