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
const { previewProductImport } = require('../src/services/quote/quoteImportPreview.service');
const { confirmProductImport } = require('../src/services/quote/quoteImportCommit.service');

const chain = (val) => ({
  select() { return this; },
  sort() { return this; },
  session() { return this; },
  lean: async () => val,
});

function stubCatalogModels({ categories = [], brands = [], attrs = [], products = [] } = {}) {
  const saved = {
    catFind: QuoteCategory.find,
    brandFind: DeviceBrand.find,
    brandFindOne: DeviceBrand.findOne,
    catFindOne: QuoteCategory.findOne,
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
  QuoteMasterAttribute.find = () => chain(attrs);
  QuoteMasterUnit.find = () => chain([]);
  QuoteProduct.find = () => chain(products);
  return () => {
    QuoteCategory.find = saved.catFind;
    DeviceBrand.find = saved.brandFind;
    DeviceBrand.findOne = saved.brandFindOne;
    QuoteCategory.findOne = saved.catFindOne;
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

test('previewProductImport blocks PUBLISHED import without PUBLISHED category, unknown brand, or invalid specs', async () => {
  const catId = '507f1f77bcf86cd799439011';
  const attrId = '507f1f77bcf86cd799439012';
  const restore = stubCatalogModels({
    categories: [
      {
        _id: catId,
        name: 'Draft Boxes',
        slug: 'draft-boxes',
        status: CONTENT_STATUS.DRAFT,
        attributes: [{ attributeId: attrId, isRequired: true, sortOrder: 0 }],
      },
    ],
    brands: [{ _id: '507f1f77bcf86cd799439013', name: 'CP Plus', slug: 'cp-plus', aliases: [], isDeleted: false }],
    attrs: [{
      _id: attrId, name: 'Material', slug: 'material', valueType: 'select',
      options: [{ label: 'PVC', value: 'pvc' }], isFilterable: false, isSearchable: false,
      sortOrder: 0, isActive: true,
    }],
  });

  QuoteImportBatch.create = async (p) => ({ _id: '507f1f77bcf86cd799439099', ...p, async save() { return this; } });
  QuoteImportRow.insertMany = async (rows) => rows;

  try {
    const csv = [
      'name,product_role,category_name,brand_name,status,image_urls,specifications',
      'Weatherproof Box,accessory,Draft Boxes,UnknownBrand,PUBLISHED,https://example.com/a.jpg,"{""material"":""steel""}"',
    ].join('\n');
    const res = await previewProductImport({
      csvContent: csv,
      mode: 'create_only',
      actor: { _id: '507f1f77bcf86cd799439001', role: ROLES.SUPER_ADMIN },
    });
    assert.equal(res.invalidRows, 1);
    const fields = new Set(res.errors.map((e) => e.field));
    assert.ok(fields.has('categoryName'), 'expected DRAFT category rejection');
    assert.ok(fields.has('brandName'), 'expected unknown brand rejection on PUBLISHED row');
    assert.ok(fields.has('specifications'), 'expected invalid select option rejection');
  } finally {
    restore();
  }
});

test('previewProductImport flags invalid JSON in specifications column', async () => {
  const restore = stubCatalogModels();
  QuoteImportBatch.create = async (p) => ({ _id: '507f1f77bcf86cd799439098', ...p, async save() { return this; } });
  QuoteImportRow.insertMany = async (rows) => rows;

  try {
    const csv = 'name,product_role,status,specifications\nItem A,main_product,DRAFT,{not-json}\n';
    const res = await previewProductImport({
      csvContent: csv,
      mode: 'create_only',
      actor: { _id: '507f1f77bcf86cd799439001', role: ROLES.ADMIN },
    });
    assert.equal(res.invalidRows, 1);
    assert.ok(res.errors.some((e) => e.field === 'specifications'));
  } finally {
    restore();
  }
});

test('confirmProductImport update_existing preserves multi-category assignments when category_name omitted', async () => {
  const cat1 = '507f1f77bcf86cd799439021';
  const cat2 = '507f1f77bcf86cd799439022';
  const prodId = '507f1f77bcf86cd799439023';
  const restore = stubCatalogModels({
    categories: [{ _id: cat1, name: 'Dome', slug: 'dome', status: CONTENT_STATUS.PUBLISHED, attributes: [] }],
  });

  const existingProduct = {
    _id: prodId,
    name: 'Dome Cam',
    slug: 'dome-cam',
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: [cat1, cat2],
    images: [{ url: 'https://example.com/cam.jpg' }],
    specifications: {},
    variants: [],
    async save() { return this; },
  };

  QuoteImportBatch.findById = async () => ({
    _id: '507f1f77bcf86cd799439097',
    mode: 'update_existing',
    status: 'previewing',
    totalRows: 1,
    invalidRows: 0,
    async save() { return this; },
  });
  QuoteImportRow.find = () => ({
    sort: async () => [{
      rowNumber: 1,
      status: 'valid',
      productId: prodId,
      rawData: { name: 'Dome Cam Updated' },
      async save() { return this; },
    }],
  });
  QuoteProduct.findById = () => ({ session: async () => existingProduct });
  QuoteCategory.exists = async () => true;

  try {
    const out = await confirmProductImport('507f1f77bcf86cd799439097', { _id: 'a1', role: ROLES.SUPER_ADMIN });
    assert.equal(out.appliedRows, 1);
    assert.deepEqual(existingProduct.categoryIds, [cat1, cat2]);
    assert.equal(existingProduct.name, 'Dome Cam Updated');
  } finally {
    restore();
  }
});

test('previewProductImport accepts PUBLISHED generic product without brand or images and normalizes warranty', async () => {
  const catId = '507f1f77bcf86cd799439031';
  const attrId = '507f1f77bcf86cd799439032';
  const restore = stubCatalogModels({
    categories: [{
      _id: catId, name: 'SMPS', slug: 'smps', status: CONTENT_STATUS.PUBLISHED,
      attributes: [{ attributeId: attrId, isRequired: false, sortOrder: 0 }],
    }],
    attrs: [{
      _id: attrId, name: 'Warranty', slug: 'warranty', valueType: 'text',
      options: [], isFilterable: false, isSearchable: true, sortOrder: 0, isActive: true,
    }],
  });
  QuoteImportBatch.create = async (p) => ({ _id: '507f1f77bcf86cd799439096', ...p, async save() { return this; } });
  QuoteImportRow.insertMany = async (rows) => rows;

  try {
    const csv = [
      'name,product_role,category_name,status,specifications',
      'Generic SMPS 16CH,accessory,SMPS,PUBLISHED,"{""warranty"":""12 months""}"',
      'Bad Warranty SMPS,accessory,SMPS,PUBLISHED,"{""warranty"":""12""}"',
      'Bad Image SMPS,accessory,SMPS,PUBLISHED,',
    ].join('\n').replace('Bad Image SMPS,accessory,SMPS,PUBLISHED,', 'Bad Image SMPS,accessory,SMPS,PUBLISHED,') + '\n';
    const csvWithBadImg = csv.replace(
      'Bad Image SMPS,accessory,SMPS,PUBLISHED,',
      'Bad Image SMPS,accessory,SMPS,PUBLISHED,"{""warranty"":""24 months""}"',
    );
    const res = await previewProductImport({
      csvContent: csvWithBadImg,
      mode: 'create_only',
      actor: { _id: '507f1f77bcf86cd799439001', role: ROLES.SUPER_ADMIN },
    });
    assert.equal(res.validRows, 2);
    assert.equal(res.invalidRows, 1);
    assert.equal(res.previewRows[0].specifications.warranty, '1 year');
    assert.equal(res.previewRows[2].specifications.warranty, '2 years');
    assert.ok(res.errors.some((e) => e.rowNumber === 2 && e.field === 'specifications'));
  } finally {
    restore();
  }
});

test('getImportTemplateCsv has no hardcoded category name and previewProductImport rejects PUBLISHED child of DRAFT parent', async () => {
  const { getImportTemplateCsv, parseCsvRecords } = require('../src/services/quote/quoteCsv.service');
  const [sample] = parseCsvRecords(getImportTemplateCsv());
  assert.equal(sample.category_name, '');
  const [dynamic] = parseCsvRecords(getImportTemplateCsv({ categoryName: 'Custom Cat', brandName: 'Custom Brand' }));
  assert.equal(dynamic.category_name, 'Custom Cat');

  const draftParentId = '507f1f77bcf86cd799439041';
  const pubChildId = '507f1f77bcf86cd799439042';
  const restore = stubCatalogModels({
    categories: [
      { _id: draftParentId, name: 'Draft Root', slug: 'draft-root', parentId: null, status: CONTENT_STATUS.DRAFT, attributes: [] },
      { _id: pubChildId, name: 'Orphan Child', slug: 'orphan-child', parentId: draftParentId, status: CONTENT_STATUS.PUBLISHED, attributes: [] },
    ],
  });
  QuoteImportBatch.create = async (p) => ({ _id: '507f1f77bcf86cd799439095', ...p, async save() { return this; } });
  QuoteImportRow.insertMany = async (rows) => rows;
  try {
    const csv = 'name,product_role,category_name,status\nOrphan Cam,main_product,Orphan Child,PUBLISHED\n';
    const res = await previewProductImport({ csvContent: csv, mode: 'create_only', actor: { _id: 'a1', role: ROLES.SUPER_ADMIN } });
    assert.equal(res.invalidRows, 1);
    assert.ok(res.errors.some((e) => e.field === 'categoryName'));
  } finally {
    restore();
  }
});
