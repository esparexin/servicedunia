import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const {
  flagProductsRequiringSpecReview,
  resolveSpecsForProductUpdate,
} = require('../src/services/quote/quoteSpecReview.service');

function chainCursor(rows) {
  return {
    select() { return this; },
    lean: async () => rows,
  };
}

test('resolveSpecsForProductUpdate allows unrelated live updates while flagging missing newly required specs', async () => {
  const fields = [
    {
      attributeId: '507f1f77bcf86cd799439011',
      slug: 'resolution',
      name: 'Resolution',
      valueType: 'select',
      options: [{ value: '2mp', label: '2MP' }],
      isRequired: true,
      isFilterable: true,
      isDisplayable: true,
      isVariantOption: false,
      section: 'essential',
      displayOrder: 0,
    },
    {
      attributeId: '507f1f77bcf86cd799439012',
      slug: 'lens-size',
      name: 'Lens Size',
      valueType: 'select',
      options: [{ value: '3-6mm', label: '3.6mm' }],
      isRequired: true,
      isFilterable: true,
      isDisplayable: true,
      isVariantOption: false,
      section: 'essential',
      displayOrder: 1,
    },
  ];
  const resolveFormFn = async () => ({ fields });

  // Unrelated name/price update on existing PUBLISHED product with missing lens-size passes & marks review
  const safeRes = await resolveSpecsForProductUpdate({
    resolveFormFn,
    categoryIds: ['507f1f77bcf86cd799439020'],
    templateId: null,
    specifications: { resolution: '2mp' },
    nextStatus: 'PUBLISHED',
    enforceRequired: false,
  });
  assert.equal(safeRes.specReviewRequired, true);
  assert.deepEqual(safeRes.cleaned, { resolution: '2mp' });

  // Explicit specification edit or DRAFT -> PUBLISHED publish enforces required fields
  await assert.rejects(
    () =>
      resolveSpecsForProductUpdate({
        resolveFormFn,
        categoryIds: ['507f1f77bcf86cd799439020'],
        templateId: null,
        specifications: { resolution: '2mp' },
        nextStatus: 'PUBLISHED',
        enforceRequired: true,
      }),
    /lens-size|Lens Size/i,
  );
});

test('flagProductsRequiringSpecReview flags out-of-sync products without overwriting existing specifications', async () => {
  const origCatFind = QuoteCategory.find;
  const origProdFind = QuoteProduct.find;
  const origUpdateMany = QuoteProduct.updateMany;
  const updates = [];

  QuoteCategory.find = () => chainCursor([
    { _id: '507f1f77bcf86cd799439020', parentId: null },
  ]);
  QuoteProduct.find = () => chainCursor([
    {
      _id: '507f1f77bcf86cd799439031',
      categoryIds: ['507f1f77bcf86cd799439020'],
      templateId: null,
      specifications: { resolution: '2mp' },
      status: 'PUBLISHED',
      specReviewRequired: false,
    },
    {
      _id: '507f1f77bcf86cd799439032',
      categoryIds: ['507f1f77bcf86cd799439020'],
      templateId: null,
      specifications: { resolution: '2mp', 'power-supply': '12v-dc' },
      status: 'PUBLISHED',
      specReviewRequired: true,
    },
  ]);
  QuoteProduct.updateMany = async (filter, update) => {
    updates.push({ filter, update });
    return { modifiedCount: 1 };
  };

  try {
    const res = await flagProductsRequiringSpecReview({
      categoryIds: ['507f1f77bcf86cd799439020'],
      resolveFormFn: async () => ({
        fields: [
          {
            attributeId: '507f1f77bcf86cd799439011',
            slug: 'power-supply',
            name: 'Power Supply',
            valueType: 'select',
            options: [{ value: '12v-dc', label: '12V DC' }],
            isRequired: true,
            isFilterable: true,
            isDisplayable: true,
            isVariantOption: false,
            section: 'essential',
            displayOrder: 0,
          },
        ],
      }),
    });
    assert.deepEqual(res, { reviewed: 2, flagged: 1 });
    assert.equal(updates.length, 2);
    assert.deepEqual(updates[0].update, { $set: { specReviewRequired: true } });
    assert.deepEqual(updates[1].update, { $set: { specReviewRequired: false } });
  } finally {
    QuoteCategory.find = origCatFind;
    QuoteProduct.find = origProdFind;
    QuoteProduct.updateMany = origUpdateMany;
  }
});
