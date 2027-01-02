import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, ROLES } = require('../src/constants');
const DeviceBrand = require('../src/models/deviceBrand.model');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
const QuoteImportBatch = require('../src/models/quoteImportBatch.model');
const QuoteImportRow = require('../src/models/quoteImportRow.model');
const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const { exportProductsToCsv, parseCsvRecords } = require('../src/services/quote/quoteCsv.service');
const { toAdminQuoteProductDetail, toPublicQuoteProductDto } = require('../src/services/quote/quoteDto');
const { previewProductImport } = require('../src/services/quote/quoteImportPreview.service');
const { confirmProductImport } = require('../src/services/quote/quoteImportCommit.service');

const chain = (val) => ({
  select() { return this; },
  sort() { return this; },
  session() { return this; },
  lean: async () => val,
});

function stubModels({ categories = [], brands = [], units = [], products = [] } = {}) {
  const saved = {
    catFind: QuoteCategory.find,
    brandFind: DeviceBrand.find,
    tplFind: QuoteFormTemplate.find,
    attrFind: QuoteMasterAttribute.find,
    unitFind: QuoteMasterUnit.find,
    prodFind: QuoteProduct.find,
    prodFindById: QuoteProduct.findById,
    prodCreate: QuoteProduct.create,
    batchCreate: QuoteImportBatch.create,
    batchFindById: QuoteImportBatch.findById,
    rowInsert: QuoteImportRow.insertMany,
    rowFind: QuoteImportRow.find,
  };
  QuoteCategory.find = () => chain(categories);
  DeviceBrand.find = () => chain(brands);
  QuoteFormTemplate.find = () => chain([]);
  QuoteMasterAttribute.find = () => chain([]);
  QuoteMasterUnit.find = () => chain(units);
  QuoteProduct.find = () => chain(products);
  return () => {
    QuoteCategory.find = saved.catFind;
    DeviceBrand.find = saved.brandFind;
    QuoteFormTemplate.find = saved.tplFind;
    QuoteMasterAttribute.find = saved.attrFind;
    QuoteMasterUnit.find = saved.unitFind;
    QuoteProduct.find = saved.prodFind;
    QuoteProduct.findById = saved.prodFindById;
    QuoteProduct.create = saved.prodCreate;
    QuoteImportBatch.create = saved.batchCreate;
    QuoteImportBatch.findById = saved.batchFindById;
    QuoteImportRow.insertMany = saved.rowInsert;
    QuoteImportRow.find = saved.rowFind;
  };
}

test('admin provenance is returned only in admin detail DTO and strictly omitted from public product DTO', () => {
  const doc = {
    _id: '507f1f77bcf86cd799439011',
    name: 'CP Plus 2MP Dome',
    slug: 'cp-plus-2mp-dome',
    status: CONTENT_STATUS.DRAFT,
    features: ['Full Color', 'Built-in Mic'],
    verificationSources: [{ label: 'Manufacturer Page', url: 'https://www.cpplusworld.com/example' }],
    lastVerifiedAt: '2027-01-02',
    unit: 'piece',
    specifications: {},
    categoryIds: [],
    variants: [],
    images: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const publicDto = toPublicQuoteProductDto(doc, new Map(), new Map());
  assert.equal('verificationSources' in publicDto, false);
  assert.equal('lastVerifiedAt' in publicDto, false);
  const adminDto = toAdminQuoteProductDetail(doc, new Map(), new Map(), { role: ROLES.SUPER_ADMIN });
  assert.equal(adminDto.verificationSources?.length, 1);
  assert.equal(adminDto.lastVerifiedAt, '2027-01-02');
});

test('exportProductsToCsv preserves features, unit, additional_categories, image metadata, relationships, and provenance', async () => {
  const c1 = '507f1f77bcf86cd799439021';
  const c2 = '507f1f77bcf86cd799439022';
  const p2 = '507f1f77bcf86cd799439024';
  const u1 = '507f1f77bcf86cd799439025';
  const restore = stubModels({
    categories: [
      { _id: c1, name: 'Dome Cameras', slug: 'dome-cameras' },
      { _id: c2, name: 'HD Cameras', slug: 'hd-cameras' },
    ],
    brands: [{ _id: '507f1f77bcf86cd799439026', name: 'CP Plus', slug: 'cp-plus' }],
  });
  let findCalls = 0;
  QuoteProduct.find = () => {
    findCalls += 1;
    if (findCalls === 1) {
      return chain([{
        _id: '507f1f77bcf86cd799439023',
        name: 'Dome Cam',
        slug: 'dome-cam',
        brandId: '507f1f77bcf86cd799439026',
        categoryIds: [c1, c2],
        unit: 'meter',
        unitId: u1,
        features: ['Color Night Vision', 'IP67'],
        images: [{ url: 'https://example.com/1.jpg', altText: 'Front view', rightsStatus: 'verified_commercial' }],
        relationships: [{ targetProductId: p2, relationshipType: 'compatible' }],
        verificationSources: [{ label: 'Datasheet', url: 'https://example.com/ds.pdf' }],
        lastVerifiedAt: '2027-01-02',
        status: CONTENT_STATUS.DRAFT,
      }]);
    }
    return chain([{ _id: p2, slug: 'psu-12v' }]);
  };

  try {
    const csv = await exportProductsToCsv({ includePricing: false });
    const [row] = parseCsvRecords(csv);
    assert.equal(row.additional_categories, 'HD Cameras');
    assert.equal(row.unit, 'meter');
    assert.equal(row.unit_id, u1);
    assert.equal(row.features, 'Color Night Vision|IP67');
    assert.equal(row.image_alt_texts, 'Front view');
    assert.equal(row.image_rights, 'verified_commercial');
    assert.equal(row.relationships, 'psu-12v:compatible');
    assert.equal(row.verification_sources, 'Datasheet | https://example.com/ds.pdf');
    assert.equal(row.last_verified_at, '2027-01-02');
  } finally {
    restore();
  }
});

test('previewProductImport validates same-batch relationships, duplicate slugs/MPNs, provenance, and image metadata', async () => {
  const restore = stubModels();
  QuoteImportBatch.create = async (p) => ({ _id: '507f1f77bcf86cd799439091', ...p, async save() { return this; } });
  QuoteImportRow.insertMany = async (rows) => rows;

  try {
    const csv = [
      'name,slug,brand_name,mpn,status,features,image_urls,image_alt_texts,image_rights,relationships,verification_sources,last_verified_at',
      'Cam One,cam-one,CP Plus,CP-01,DRAFT,Mic|Color,https://example.com/a.jpg,Cam photo,verified_commercial,psu-one:compatible,Datasheet | https://cpplus.test/a,2027-01-02',
      'PSU One,psu-one,CP Plus,PSU-01,DRAFT,16 Channel,,,,,,,,',
      'Cam Dup,cam-one,CP Plus,CP-01,DRAFT,,https://example.com/b.jpg,Alt1|Extra,,,bad-url-entry,not-a-date',
      'Dangling,dangling-cam,,D-01,DRAFT,,,,,missing-target:compatible,,',
    ].join('\n');
    const res = await previewProductImport({
      csvContent: csv,
      mode: 'create_only',
      actor: { _id: '507f1f77bcf86cd799439001', role: ROLES.ADMIN },
    });
    assert.equal(res.validRows, 2);
    assert.equal(res.invalidRows, 2);
    const r3Fields = new Set(res.errors.filter((e) => e.rowNumber === 3).map((e) => e.field));
    assert.ok(r3Fields.has('slug'));
    assert.ok(r3Fields.has('mpn'));
    assert.ok(r3Fields.has('imageAltTexts'));
    assert.ok(r3Fields.has('verificationSources'));
    assert.ok(r3Fields.has('lastVerifiedAt'));
    assert.ok(res.errors.some((e) => e.rowNumber === 4 && e.field === 'relationships'));
  } finally {
    restore();
  }
});

test('confirmProductImport update_existing preserves omitted extended fields when CSV columns are absent', async () => {
  const prodId = '507f1f77bcf86cd799439081';
  const existing = {
    _id: prodId,
    name: 'Existing Cam',
    slug: 'existing-cam',
    status: CONTENT_STATUS.DRAFT,
    unit: 'box',
    features: ['Keep Feature'],
    verificationSources: [{ label: 'Keep Source', url: 'https://example.com/keep' }],
    lastVerifiedAt: '2026-12-01',
    categoryIds: ['507f1f77bcf86cd799439021'],
    images: [{ url: 'https://example.com/keep.jpg', altText: 'Keep alt', rightsStatus: 'verified_commercial' }],
    specifications: {},
    variants: [],
    async save() { return this; },
  };
  const restore = stubModels();
  QuoteImportBatch.findById = async () => ({
    _id: '507f1f77bcf86cd799439092',
    mode: 'update_existing',
    status: 'previewing',
    totalRows: 1,
    invalidRows: 0,
    async save() { return this; },
  });
  QuoteImportRow.find = () => ({
    sort: async () => [{ rowNumber: 1, status: 'valid', productId: prodId, rawData: { name: 'Updated Cam' }, async save() { return this; } }],
  });
  QuoteProduct.findById = () => ({ session: async () => existing });

  try {
    const out = await confirmProductImport('507f1f77bcf86cd799439092', { _id: 'a1', role: ROLES.ADMIN });
    assert.equal(out.appliedRows, 1);
    assert.equal(existing.name, 'Updated Cam');
    assert.equal(existing.unit, 'box');
    assert.deepEqual(existing.features, ['Keep Feature']);
    assert.equal(existing.lastVerifiedAt, '2026-12-01');
    assert.equal(existing.verificationSources.length, 1);
    assert.equal(existing.images[0].altText, 'Keep alt');
  } finally {
    restore();
  }
});
