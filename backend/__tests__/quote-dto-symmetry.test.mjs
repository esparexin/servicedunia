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
} = require('@servicedunia/contracts');
const { toAdminQuoteProductDetail, toAdminQuotationDetail } = require('../src/services/quote/quoteDto');
const { toMasterAttributeDto } = require('../src/services/quote/quoteMasterDto');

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
});

test('quotation DTO normalizes legacy PG UUID revision snapshots and strips extra snapshot keys', () => {
  const pid = new mongoose.Types.ObjectId();
  const migratedRevQ = toAdminQuotationDetail({
    _id: new mongoose.Types.ObjectId(),
    referenceNumber: 'ENQ-20261219-LNN6',
    customerName: 'Legacy User',
    status: QUOTE_STATUS.DELIVERED,
    revisionNumber: 1,
    subtotalPaise: 339900,
    discountTotalPaise: 0,
    grandTotalPaise: 339900,
    expectedResponseText: null,
    customerAddress: null,
    companySnapshot: {
      companyName: 'ServiceDunia',
      updatedAt: '2026-12-19T00:00:00Z',
      responseTimeframe: 'Within 24h',
      autoIssueQuotations: true,
    },
    items: [
      {
        _id: new mongoose.Types.ObjectId(),
        productId: pid,
        productName: '16Ch SMPS',
        productSlug: '16ch-smps',
        quantity: 1,
        unit: 'piece',
        discountType: PRICING_DISCOUNT_TYPES.NONE,
      },
    ],
    revisions: [
      {
        _id: new mongoose.Types.ObjectId(),
        revisionNumber: 1,
        subtotalPaise: 339900,
        discountTotalPaise: 0,
        grandTotalPaise: 339900,
        itemsSnapshot: [
          {
            id: 'legacy-item-1',
            productId: '95cd2999-07f8-4a99-befa-9e1ba8e30b06',
            productName: '16Ch SMPS',
            productSlug: '16ch-smps',
            quantity: 1,
            unit: 'piece',
            discountType: PRICING_DISCOUNT_TYPES.NONE,
          },
        ],
      },
    ],
  });
  assert.equal('expectedResponseText' in migratedRevQ, false);
  assert.equal('customerAddress' in migratedRevQ, false);
  assert.equal(migratedRevQ.revisions[0].itemsSnapshot[0].productId, String(pid));
  assert.equal('updatedAt' in migratedRevQ.companySnapshot, false);
  assert.doesNotThrow(() => adminQuotationDetailSchema.parse(migratedRevQ));
});

test('category DTO and optional helpers strip legacy nulls while preserving parentId nullability', () => {
  const { quoteCategoryResponseSchema } = require('@servicedunia/contracts');
  const { pickDefinedOptional, toQuoteCategoryDto, unsetNullishFields } = require('../src/services/quote/quoteDto');
  const catDto = toQuoteCategoryDto({
    _id: new mongoose.Types.ObjectId(),
    name: 'Dome Cameras',
    slug: 'dome-cameras',
    parentId: null,
    description: null,
    imageUrl: '',
    displayOrder: 0,
    status: 'PUBLISHED',
  });
  assert.equal(catDto.parentId, null);
  assert.equal('description' in catDto, false);
  assert.equal('imageUrl' in catDto, false);
  assert.doesNotThrow(() => quoteCategoryResponseSchema.parse(catDto));

  assert.deepEqual(pickDefinedOptional({ a: null, b: '', c: 'ok' }, ['a', 'b', 'c']), { c: 'ok' });
  const unsetCalls = [];
  const fakeDoc = { set: (k, v) => unsetCalls.push([k, v]) };
  const patch = { mpn: null, model: '', name: 'Cam' };
  unsetNullishFields(fakeDoc, patch, ['mpn', 'model']);
  assert.deepEqual(unsetCalls, [['mpn', undefined], ['model', undefined]]);
  assert.deepEqual(patch, { name: 'Cam' });
});
