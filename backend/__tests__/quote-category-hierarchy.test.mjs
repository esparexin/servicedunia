import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS } = require('../src/constants');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
const QuoteMasterModel = require('../src/models/quoteMasterModel.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const {
  assertCategorySafeToDelete,
  assertNoParentCycle,
  assertParentAllowsPublication,
} = require('../src/services/quote/quoteCategoryGuards.service');
const { toPublicQuoteProductDto, toQuoteCategoryDto } = require('../src/services/quote/quoteDto');

test('quoteCategoryGuards enforce cycles, parent existence, unpublished parent publication blocks, and delete safeguards', async () => {
  const origCatById = QuoteCategory.findById;
  const origCatExists = QuoteCategory.exists;
  const origProdExists = QuoteProduct.exists;
  const origTplExists = QuoteFormTemplate.exists;
  const origModelExists = QuoteMasterModel.exists;

  const c1 = '507f1f77bcf86cd799439001';
  const c2 = '507f1f77bcf86cd799439002';
  const nodes = {
    [c1]: { _id: c1, name: 'Cameras', parentId: c2, status: CONTENT_STATUS.DRAFT },
    [c2]: { _id: c2, name: 'Analog', parentId: null, status: CONTENT_STATUS.DRAFT },
  };
  QuoteCategory.findById = async (id) => nodes[String(id)] || null;

  try {
    await assert.rejects(() => assertNoParentCycle(c1, c1), /own parent/i);
    await assert.rejects(() => assertNoParentCycle(c2, c1), /cycle detected/i);
    await assert.rejects(() => assertNoParentCycle(c2, '507f1f77bcf86cd799439099'), /Parent category not found/i);
    await assert.rejects(
      () => assertParentAllowsPublication(c2, CONTENT_STATUS.PUBLISHED),
      /Publish parent category/i,
    );

    QuoteProduct.exists = async () => false;
    QuoteCategory.exists = async () => false;
    QuoteFormTemplate.exists = async () => ({ _id: 'tpl1' });
    QuoteMasterModel.exists = async () => false;
    await assert.rejects(() => assertCategorySafeToDelete(c1), /Specification Templates/);

    QuoteFormTemplate.exists = async () => false;
    QuoteMasterModel.exists = async () => ({ _id: 'mdl1' });
    await assert.rejects(() => assertCategorySafeToDelete(c1), /Master Models/);
  } finally {
    QuoteCategory.findById = origCatById;
    QuoteCategory.exists = origCatExists;
    QuoteProduct.exists = origProdExists;
    QuoteFormTemplate.exists = origTplExists;
    QuoteMasterModel.exists = origModelExists;
  }
});

test('quote DTOs map category imageAlt/productCount and structured product features without empty/null leakage', () => {
  const catDto = toQuoteCategoryDto({
    _id: '507f1f77bcf86cd799439011',
    name: 'Dome Cameras',
    slug: 'dome-cameras',
    parentId: '507f1f77bcf86cd799439010',
    imageUrl: 'https://cdn.example.com/dome.webp',
    imageAlt: 'Dome CCTV camera category',
    productCount: 4,
    status: CONTENT_STATUS.PUBLISHED,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  assert.equal(catDto.imageAlt, 'Dome CCTV camera category');
  assert.equal(catDto.productCount, 4);

  const pubWithFeatures = toPublicQuoteProductDto(
    {
      _id: '507f1f77bcf86cd799439021',
      slug: '4mp-dome',
      name: '4MP Dome Camera',
      unit: 'piece',
      features: ['Color Night Vision', '  IP67 Metal Body  ', ''],
      specifications: {},
      categoryIds: [],
      variants: [],
      images: [],
    },
    new Map(),
    new Map(),
  );
  assert.deepEqual(pubWithFeatures.features, ['Color Night Vision', 'IP67 Metal Body']);

  const pubNoFeatures = toPublicQuoteProductDto(
    {
      _id: '507f1f77bcf86cd799439022',
      slug: 'bnc-pin',
      name: 'BNC Pin',
      unit: 'piece',
      features: [],
      specifications: {},
      categoryIds: [],
      variants: [],
      images: [],
    },
    new Map(),
    new Map(),
  );
  assert.equal('features' in pubNoFeatures, false);
});
