import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const DeviceBrand = require('../src/models/deviceBrand.model');
const QuoteImportBatch = require('../src/models/quoteImportBatch.model');
const QuoteImportRow = require('../src/models/quoteImportRow.model');
const PublicationAuditLog = require('../src/models/publicationAuditLog.model');
const Category = require('../src/models/category.model');
const Service = require('../src/models/service.model');
const Blog = require('../src/models/blog.model');
const mediaLifecycle = require('../src/services/mediaLifecycle.service');
const { buildSpecAndClauses } = require('../src/services/quote/quoteCatalogueFilters');
const { listPublicQuoteProducts } = require('../src/services/quote/quoteCataloguePublic.service');
const { updateProduct } = require('../src/services/quote/quoteProductAdmin.service');
const { previewProductImport } = require('../src/services/quote/quoteImportPreview.service');
const { backfillSlugLocks } = require('../src/scripts/backfillSlugLocks');

function chainCursor(rows) {
  const cursor = {
    sort() { return cursor; },
    skip() { return cursor; },
    limit() { return cursor; },
    select() { return cursor; },
    lean: async () => rows,
  };
  return cursor;
}

test('buildSpecAndClauses + listPublicQuoteProducts push spec filters and pagination to DB queries', async () => {
  const clauses = buildSpecAndClauses({ resolution: ['2MP', '4MP'], poe: ['true'], channels: ['8'] });
  assert.equal(clauses.length, 3);
  assert.deepEqual(clauses[1].$or[0]['specifications.poe'].$in, ['true', true]);
  assert.deepEqual(clauses[2].$or[0]['specifications.channels'].$in, ['8', 8]);

  const origCatFind = QuoteCategory.find;
  const origProdFind = QuoteProduct.find;
  const origProdCount = QuoteProduct.countDocuments;
  const origBrandFind = DeviceBrand.find;
  const seen = { filters: [], skips: [], limits: [] };

  QuoteCategory.find = () => chainCursor([
    { _id: '507f1f77bcf86cd799439011', name: 'Cameras', slug: 'cameras', parentId: null, status: 'PUBLISHED' },
  ]);
  DeviceBrand.find = () => chainCursor([]);
  QuoteProduct.find = (filter) => {
    seen.filters.push(filter);
    return {
      sort() { return this; },
      skip(n) { seen.skips.push(n); return this; },
      limit(n) { seen.limits.push(n); return this; },
      lean: async () => [],
    };
  };
  QuoteProduct.countDocuments = async (filter) => {
    seen.filters.push(filter);
    return 17;
  };

  try {
    const res = await listPublicQuoteProducts({ specs: 'resolution=2MP', limit: 12, offset: 24 });
    assert.equal(res.total, 17);
    assert.equal(seen.skips[0], 24);
    assert.equal(seen.limits[0], 12);
    assert.equal(seen.filters[0].status, 'PUBLISHED');
    assert.ok(Array.isArray(seen.filters[0].$and));
    assert.deepEqual(seen.filters[0].$and[0].$or[0]['specifications.resolution'].$in, ['2MP']);
  } finally {
    QuoteCategory.find = origCatFind;
    QuoteProduct.find = origProdFind;
    QuoteProduct.countDocuments = origProdCount;
    DeviceBrand.find = origBrandFind;
  }
});

test('updateProduct validates new patch.specifications and images before enforcing PUBLISHED rules', async () => {
  const origFindById = QuoteProduct.findById;
  const origTemplateFind = QuoteFormTemplate.find;
  const origAttrFind = QuoteMasterAttribute.find;
  const origUnitFind = QuoteMasterUnit.find;
  const origCatFind = QuoteCategory.find;
  const origBrandFindById = DeviceBrand.findById;
  const origAuditCreate = PublicationAuditLog.create;
  const origMarkMedia = mediaLifecycle.markMediaSaved;

  const doc = {
    _id: '507f1f77bcf86cd799439099',
    name: 'Dome Cam',
    slug: 'dome-cam',
    productRole: 'main_product',
    status: 'DRAFT',
    slugLocked: false,
    categoryIds: ['507f1f77bcf86cd799439011'],
    templateId: null,
    specifications: {},
    images: [],
    variants: [],
    mrpPaise: 1000,
    offerPricePaise: 900,
    discountType: 'fixed',
    discountValue: 100,
    set(k, v) { this[k] = v; },
    async save() { return this; },
    toObject() { return { ...this }; },
  };

  QuoteProduct.findById = async () => doc;
  QuoteFormTemplate.find = () => chainCursor([]);
  QuoteMasterUnit.find = () => chainCursor([]);
  QuoteMasterAttribute.find = () => chainCursor([
    {
      _id: '507f1f77bcf86cd799439001',
      name: 'Resolution',
      slug: 'resolution',
      valueType: 'select',
      options: [{ value: '2MP', label: '2MP' }, { value: '4MP', label: '4MP' }],
      allowMultiple: false,
    },
  ]);
  QuoteCategory.find = () => chainCursor([
    {
      _id: '507f1f77bcf86cd799439011',
      parentId: null,
      name: 'Cameras',
      slug: 'cameras',
      status: 'PUBLISHED',
      attributes: [{ attributeId: '507f1f77bcf86cd799439001', isRequired: true, sortOrder: 0 }],
    },
  ]);
  DeviceBrand.findById = () => chainCursor(null);
  PublicationAuditLog.create = async () => ({});
  mediaLifecycle.markMediaSaved = async () => {};

  const sampleImages = [{ _id: '507f1f77bcf86cd799439055', url: 'https://res.cloudinary.com/demo/image/upload/v1/a.jpg', sortOrder: 0, isPrimary: true }];
  try {
    await assert.rejects(
      () => updateProduct(doc._id, { status: 'PUBLISHED', images: sampleImages }, { role: 'SUPER_ADMIN' }),
      /required/i,
    );

    const updated = await updateProduct(
      doc._id,
      {
        status: 'PUBLISHED',
        images: sampleImages,
        specifications: { resolution: '2MP' },
      },
      { role: 'SUPER_ADMIN', _id: 'sa1', email: 'sa@test.local' },
    );
    assert.equal(updated.status, 'PUBLISHED');
    assert.deepEqual(doc.specifications, { resolution: '2MP' });
  } finally {
    QuoteProduct.findById = origFindById;
    QuoteFormTemplate.find = origTemplateFind;
    QuoteMasterAttribute.find = origAttrFind;
    QuoteMasterUnit.find = origUnitFind;
    QuoteCategory.find = origCatFind;
    DeviceBrand.findById = origBrandFindById;
    PublicationAuditLog.create = origAuditCreate;
    mediaLifecycle.markMediaSaved = origMarkMedia;
  }
});

test('previewProductImport queries only matched identifiers with minimal projection', async () => {
  const origFind = QuoteProduct.find;
  const origBatchCreate = QuoteImportBatch.create;
  const origRowInsert = QuoteImportRow.insertMany;
  let capturedFilter;
  let capturedSelect;

  QuoteProduct.find = (filter) => {
    capturedFilter = filter;
    return {
      select(fields) {
        capturedSelect = fields;
        return this;
      },
      lean: async () => [],
    };
  };
  QuoteImportBatch.create = async (payload) => ({
    _id: '507f1f77bcf86cd799439111',
    ...payload,
    async save() { return this; },
  });
  QuoteImportRow.insertMany = async (rows) => rows;

  try {
    const csv = 'name,product_role,category_name,mrp_paise,selling_price_paise,status\nCam Pro,main_product,CCTV,5000,4500,DRAFT\n';
    const res = await previewProductImport({ csvContent: csv, mode: 'create_only', actor: { _id: 'a1', role: 'ADMIN' } });
    assert.equal(res.totalRows, 1);
    assert.ok(Array.isArray(capturedFilter.$or));
    assert.equal(capturedSelect, '_id slug status images variants._id variants.sku');
  } finally {
    QuoteProduct.find = origFind;
    QuoteImportBatch.create = origBatchCreate;
    QuoteImportRow.insertMany = origRowInsert;
  }
});

test('backfillSlugLocks stays dry-run unless --apply and --confirm-apply are passed', async () => {
  await assert.rejects(
    () => backfillSlugLocks({ apply: true, confirmApply: false, connect: async () => {}, disconnect: async () => {} }),
    /--confirm-apply/,
  );

  const models = [Category, Service, Blog, DeviceBrand, QuoteCategory, QuoteProduct];
  const origs = new Map();
  let updateCalls = 0;

  for (const M of models) {
    origs.set(M, { find: M.find, updateMany: M.updateMany });
    M.find = () => chainCursor(M === Category ? [{ _id: 'c1', slug: 'cctv', status: 'PUBLISHED', slugLocked: false }] : []);
    M.updateMany = async () => {
      updateCalls += 1;
      return { modifiedCount: 1 };
    };
  }
  const origDistinct = PublicationAuditLog.distinct;
  PublicationAuditLog.distinct = async () => [];

  try {
    const dry = await backfillSlugLocks({ apply: false, connect: async () => {}, disconnect: async () => {} });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.collections.Category.pendingCount, 1);
    assert.equal(updateCalls, 0);

    const applied = await backfillSlugLocks({ apply: true, confirmApply: true, connect: async () => {}, disconnect: async () => {} });
    assert.equal(applied.dryRun, false);
    assert.equal(applied.collections.Category.modifiedCount, 1);
    assert.equal(updateCalls, 1);
  } finally {
    PublicationAuditLog.distinct = origDistinct;
    for (const [M, o] of origs) {
      M.find = o.find;
      M.updateMany = o.updateMany;
    }
  }
});
