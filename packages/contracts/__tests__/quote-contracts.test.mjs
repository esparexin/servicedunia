import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esmContracts from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjsContracts = require('../dist/cjs/index.js');

const OID_1 = '507f1f77bcf86cd799439011';
const OID_2 = '507f1f77bcf86cd799439012';
const OID_3 = '507f1f77bcf86cd799439013';

test('CJS and ESM builds expose identical SmartQuote enums, endpoints, and pricing helpers', () => {
  assert.deepEqual(cjsContracts.QUOTE_STATUS, esmContracts.QUOTE_STATUS);
  assert.deepEqual(cjsContracts.QUOTE_STORAGE_KEYS, esmContracts.QUOTE_STORAGE_KEYS);
  assert.equal(cjsContracts.API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS, '/public/quote/products');
  assert.equal(esmContracts.API_ENDPOINTS.ADMIN.QUOTATIONS, '/admin/quotations');
  assert.equal(
    esmContracts.API_ENDPOINTS.PUBLIC.QUOTE_GUEST_QUOTATION_PDF(OID_1),
    `/public/quote/guest/quotations/${OID_1}/pdf`,
  );
});

test('calculateQuotePricing preserves exact integer-paise math, rounding, and MRP bounds', () => {
  const pct = esmContracts.calculateQuotePricing({
    mrpPaise: 500000,
    offerPricePaise: 400000,
    discountType: 'percentage',
    discountValue: 1250,
    quantity: 3,
  });
  assert.equal(pct.discountAmountPaise, 50000);
  assert.equal(pct.finalUnitPricePaise, 350000);
  assert.equal(pct.lineTotalPaise, 1050000);
  assert.equal(pct.savingsAgainstMrpPaise, 450000);

  const rounded = esmContracts.calculateQuotePricing({
    mrpPaise: 10000,
    offerPricePaise: 9999,
    discountType: 'percentage',
    discountValue: 333,
    quantity: 2,
  });
  assert.equal(rounded.discountAmountPaise, Math.round((9999 * 333) / 10000));
  assert.equal(rounded.lineTotalPaise, rounded.finalUnitPricePaise * 2);

  assert.throws(() =>
    esmContracts.calculateQuotePricing({
      mrpPaise: 1000,
      offerPricePaise: 1500,
      discountType: 'none',
      discountValue: 0,
      quantity: 1,
    }),
  );
  assert.equal(esmContracts.rupeesToPaise('1234.56'), 123456);
  assert.equal(esmContracts.formatInrFromPaise(123456), '₹1234.56');
});

test('publicQuoteProductSchema strictly omits private pricing and discount fields', () => {
  const basePublic = {
    id: OID_1,
    slug: '4mp-dome-camera',
    name: '4MP Dome Camera',
    model: 'DC-400',
    description: 'Indoor dome camera',
    unit: 'piece',
    specifications: { resolution: '4mp' },
    brand: { id: OID_2, name: 'Hikvision', slug: 'hikvision' },
    categories: [{ id: OID_3, name: 'CCTV Cameras', slug: 'cctv-cameras' }],
    variants: [],
    images: [{ url: 'https://example.com/cam.webp', altText: 'Camera', isPrimary: true }],
  };
  assert.equal(esmContracts.publicQuoteProductSchema.safeParse(basePublic).success, true);

  for (const secretField of ['mrpPaise', 'offerPricePaise', 'discountType', 'discountValue']) {
    assert.equal(
      esmContracts.publicQuoteProductSchema.safeParse({ ...basePublic, [secretField]: 1000 })
        .success,
      false,
      `publicQuoteProductSchema must reject ${secretField}`,
    );
  }
});

test('canTransitionQuotation enforces D-08 state machine and terminal states', () => {
  assert.equal(esmContracts.canTransitionQuotation('submitted', 'draft'), true);
  assert.equal(esmContracts.canTransitionQuotation('submitted', 'issued'), true);
  assert.equal(esmContracts.canTransitionQuotation('submitted', 'rejected'), true);
  assert.equal(esmContracts.canTransitionQuotation('submitted', 'delivered'), false);
  assert.equal(esmContracts.canTransitionQuotation('draft', 'issued'), true);
  assert.equal(esmContracts.canTransitionQuotation('issued', 'delivered'), true);
  assert.equal(esmContracts.canTransitionQuotation('delivered', 'issued'), false);
  assert.equal(esmContracts.canTransitionQuotation('rejected', 'issued'), false);

  assert.equal(
    esmContracts.customerEnquiryCreateSchema.safeParse({
      customerName: 'Palnadu Client',
      customerPhone: 'ServiceDunia',
      items: [{ itemType: 'unlisted', productName: 'Cable', unit: 'piece', quantity: 1 }],
    }).success,
    false,
    'customerEnquiryCreateSchema must reject non-numeric alphabetic phone strings',
  );
  assert.equal(
    esmContracts.customerEnquiryCreateSchema.safeParse({
      customerName: 'Palnadu Client',
      customerPhone: '+91 90307-87819',
      items: [{ itemType: 'unlisted', productName: 'Cable', unit: 'piece', quantity: 1 }],
    }).data?.customerPhone,
    '9030787819',
    'customerEnquiryCreateSchema must normalize Indian mobile numbers',
  );
});

test('spec filters, route state, regex safety, and form validation work deterministically', () => {
  const parsed = esmContracts.parseSpecFilters('resolution=4mp,2mp;camera-shape=dome');
  assert.deepEqual(parsed, { resolution: ['2mp', '4mp'], 'camera-shape': ['dome'] });
  assert.equal(esmContracts.encodeSpecFilters(parsed), 'camera-shape=dome;resolution=2mp,4mp');

  const route = esmContracts.parseQuoteCatalogueRouteState({
    category: 'cctv-cameras',
    sort: 'name_asc',
    page: '2',
  });
  assert.equal(route.isListing, true);
  assert.equal(route.category, 'cctv-cameras');
  assert.equal(route.page, 2);

  assert.equal(esmContracts.isSafeValidationRegex('^[A-Z0-9-]+$'), true);
  assert.equal(esmContracts.isSafeValidationRegex('(a+)+$'), false);
  assert.equal(esmContracts.isSafeValidationRegex('(?=lookahead)'), false);

  const brandMatch = esmContracts.resolveQuoteBrandFromCatalog('UNV', [
    { id: OID_1, name: 'Uniview', slug: 'uniview', aliases: ['unv'] },
  ]);
  assert.equal(brandMatch?.match.slug, 'uniview');

  const fields = [
    {
      attributeId: OID_1,
      slug: 'channels',
      name: 'Channels',
      valueType: 'number',
      unitId: null,
      unitSymbol: 'Ch',
      options: [],
      conditionalRule: null,
      isRequired: true,
      section: 'essential',
      sortOrder: 1,
      defaultValue: null,
      isVariantOption: false,
      source: 'template',
      sourceTemplateId: OID_2,
      sourceCategoryId: OID_3,
      minValue: 1,
      maxValue: 64,
      stepValue: 1,
    },
  ];
  assert.equal(
    esmContracts.validateSpecificationsAgainstFields(fields, {}, { enforceRequired: true }),
    '"Channels" is required before publishing.',
  );
  assert.equal(
    esmContracts.validateSpecificationsAgainstFields(fields, { channels: 16 }, { enforceRequired: true }),
    null,
  );

  const formattedAddr = esmContracts.formatQuoteCustomerAddress({
    line1: 'Main Road',
    city: 'Macherla',
    state: 'AP',
    postalCode: '522426',
    country: 'India',
  });
  assert.ok(formattedAddr.includes('Macherla, AP - 522426, India'));

  const enquiryOk = esmContracts.customerEnquiryCreateSchema.safeParse({
    customerName: 'Asha Enterprise',
    items: [
      { itemType: 'catalogue', productId: OID_1, quantity: 2 },
      { itemType: 'unlisted', productName: '16CH PoE Switch', unit: 'unit', quantity: 1 },
    ],
  });
  assert.equal(enquiryOk.success, true);

  assert.equal(esmContracts.quoteDeleteResponseSchema.safeParse({ id: OID_1 }).success, true);
  assert.equal(esmContracts.quoteDeleteResponseSchema.safeParse({ id: 'bad' }).success, false);
  assert.equal(esmContracts.masterUnitListResponseSchema.safeParse({ items: [] }).success, true);
  assert.equal(esmContracts.masterModelListResponseSchema.safeParse({ items: [] }).success, true);
  assert.equal(esmContracts.masterAttributeListResponseSchema.safeParse({ items: [] }).success, true);
  assert.equal(esmContracts.categoryAttributeListResponseSchema.safeParse({ items: [] }).success, true);
  assert.equal(esmContracts.quoteImportBatchListResponseSchema.safeParse({ items: [], total: 0 }).success, true);

  const reachable = esmContracts.filterReachablePublishedCategories([
    { id: OID_1, parentId: null },
    { id: OID_2, parentId: OID_1 },
    { id: OID_3, parentId: '507f1f77bcf86cd799439099' },
  ]);
  assert.deepEqual(reachable.map((c) => c.id), [OID_1, OID_2]);
  assert.deepEqual(esmContracts.collectDescendantCategoryIds(OID_1, reachable), [OID_1, OID_2]);

  assert.equal(esmContracts.QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED, 0);
  const pubNoBrandNoImg = esmContracts.adminQuoteProductCreateSchema.safeParse({
    name: 'Generic 16CH SMPS',
    slug: 'generic-16ch-smps',
    status: 'PUBLISHED',
    categoryIds: [OID_1],
    images: [],
  });
  assert.equal(pubNoBrandNoImg.success, true, 'Published product without brand or images must be allowed');
  const badUrlImg = esmContracts.adminQuoteProductCreateSchema.safeParse({
    name: 'Generic Item',
    slug: 'generic-item',
    status: 'PUBLISHED',
    images: [{ url: 'not-a-url', altText: 'bad', sortOrder: 0, isPrimary: true }],
  });
  assert.equal(badUrlImg.success, false, 'Invalid supplied image URL must fail validation');

  assert.equal(esmContracts.formatSpecificationValue('warranty', '6 months'), '6 Months');
  assert.equal(esmContracts.formatSpecificationValue('warranty', '12 months'), '1 Year');
  assert.equal(esmContracts.formatSpecificationValue('warranty', '18 months'), '18 Months');
  assert.equal(esmContracts.formatSpecificationValue('warranty', '24 months'), '2 Years');
  assert.equal(esmContracts.formatSpecificationValue('warranty', '36 months'), '3 Years');
  assert.equal(esmContracts.normalizeWarrantyForSave('12 months'), '1 year');
  assert.equal(esmContracts.normalizeWarrantyForSave('24 months'), '2 years');
  assert.equal(esmContracts.formatSpecificationValue('warranty', '1'), '');
  assert.deepEqual(esmContracts.formatProductSpecifications({ warranty: '1' }), []);
  const warrantyField = { ...fields[0], attributeId: OID_2, slug: 'warranty', name: 'Warranty', valueType: 'text', isRequired: false };
  assert.ok(esmContracts.validateSpecValueType(warrantyField, '12'));
  assert.equal(esmContracts.validateSpecValueType(warrantyField, '12 months'), null);

  const resField = {
    ...fields[0], attributeId: OID_3, slug: 'resolution', name: 'Resolution', valueType: 'text', isRequired: true,
    options: [{ value: '2mp', label: '2MP (1080p)' }, { value: '2-4mp', label: '2.4MP' }],
  };
  assert.deepEqual(esmContracts.cleanSpecificationsForSave({ resolution: '2.4MP' }, [resField]), { resolution: '2-4mp' });
  assert.ok(esmContracts.validateSpecValueType(resField, '2.4MP'));
  assert.equal(esmContracts.validateSpecValueType(resField, '2-4mp'), null);

  for (const copy of Object.values(esmContracts.QUOTE_PRICING_DISCLOSURES)) {
    assert.ok(copy.toLowerCase().includes('does not confirm a purchase'));
    assert.ok(!/during the purchase process|at purchase/i.test(copy));
  }
});
