import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const { toPublicQuoteProductDto } = require('../src/services/quote/quoteDto');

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
  QuoteCategory.find = () => chain([{ _id: pubId, parentId: null, status: 'PUBLISHED' }]);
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
        ? { _id: pubId, slug: 'pub-cam', status: 'PUBLISHED', categoryIds: [pubId], specifications: {}, images: [], save: async () => {} }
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
