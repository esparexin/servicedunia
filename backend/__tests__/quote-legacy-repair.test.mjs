import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, ROLES } = require('../src/constants');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const { updateCategoryStatus } = require('../src/services/quote/quoteCategoryAdmin.service');
const { repairQuoteLegacySpecs } = require('../src/scripts/repairQuoteLegacySpecs');

test('updateCategoryStatus rejects unpublishing a category when published products have no alternate reachable category', async () => {
  const origCatFindById = QuoteCategory.findById;
  const origCatFind = QuoteCategory.find;
  const origProdFind = QuoteProduct.find;
  const c1 = '507f1f77bcf86cd7994390a1';
  const c2 = '507f1f77bcf86cd7994390a2';
  let savedCount = 0;

  QuoteCategory.findById = async () => ({
    _id: c1, name: 'Dome Cameras', slug: 'dome-cameras', parentId: null, status: CONTENT_STATUS.PUBLISHED,
    async save() { savedCount += 1; return this; },
    toObject() { return { ...this, createdAt: new Date(), updatedAt: new Date() }; },
  });
  QuoteCategory.find = () => ({
    select: () => ({
      lean: async () => [
        { _id: c1, parentId: null, status: CONTENT_STATUS.PUBLISHED },
        { _id: c2, parentId: null, status: CONTENT_STATUS.PUBLISHED },
      ],
    }),
  });
  QuoteProduct.find = () => ({
    select: () => ({
      lean: async () => [{ name: 'CP Plus Dome', categoryIds: [c1] }],
    }),
  });

  try {
    await assert.rejects(
      () => updateCategoryStatus(c1, CONTENT_STATUS.DRAFT, { _id: 'sa1', role: ROLES.SUPER_ADMIN }),
      /rely on it as their only published category/,
    );
    assert.equal(savedCount, 0);

    QuoteProduct.find = () => ({
      select: () => ({
        lean: async () => [{ name: 'Multi Cat Cam', categoryIds: [c1, c2] }],
      }),
    });
    const res = await updateCategoryStatus(c1, CONTENT_STATUS.DRAFT, { _id: 'sa1', role: ROLES.SUPER_ADMIN });
    assert.equal(res.status, CONTENT_STATUS.DRAFT);
    assert.equal(savedCount, 1);
  } finally {
    QuoteCategory.findById = origCatFindById;
    QuoteCategory.find = origCatFind;
    QuoteProduct.find = origProdFind;
  }
});

test('repairQuoteLegacySpecs enforces --confirm-apply, repairs invalid specs idempotently, and flags unverified specs', async () => {
  await assert.rejects(
    () => repairQuoteLegacySpecs({ apply: true, confirmApply: false, connect: async () => {}, disconnect: async () => {} }),
    /--confirm-apply/,
  );

  const sampleDocs = [
    {
      _id: '507f1f77bcf86cd7994390b1',
      slug: '16ch-smps',
      name: '16ch SMPS',
      categoryIds: [],
      specifications: { warranty: '1', 'output-channels': 16 },
    },
    {
      _id: '507f1f77bcf86cd7994390b2',
      slug: 'cp-unc-be51e-vmd-q-5mp-network-box-camera',
      name: 'CP-UNC-BE51E-VMD-Q 5MP Network Box Camera',
      categoryIds: [],
      specifications: { warranty: '`', resolution: '4mp', 'camera-shape': 'dome' },
    },
    {
      _id: '507f1f77bcf86cd7994390b3',
      slug: 'cp-plus-2-4mp-full-colour-hd-dome-camera-20-m-range-built-in-mic-code-cp-gpc-da24pl2c-se',
      name: 'CP Plus 2.4MP Full-Colour HD Dome Camera',
      categoryIds: [],
      templateId: null,
      specifications: { warranty: '1Year', resolution: '2.4MP', 'audio-support': 'none' },
    },
  ];
  const updateCalls = [];
  const fakeModel = {
    find: () => ({ lean: async () => sampleDocs }),
    updateOne: async (filter, op) => {
      updateCalls.push({ filter, op });
      return { modifiedCount: 1 };
    },
  };
  const fakeResolve = async () => ({
    fields: [
      {
        slug: 'resolution', name: 'Resolution', valueType: 'text', conditionalRule: null,
        options: [{ value: '2-4mp', label: '2.4MP' }, { value: '4mp', label: '4MP' }],
      },
      { slug: 'warranty', name: 'Warranty', valueType: 'text', conditionalRule: null, options: [] },
    ],
  });

  const dry = await repairQuoteLegacySpecs({
    apply: false, connect: async () => {}, disconnect: async () => {}, models: { QuoteProduct: fakeModel }, resolveForm: fakeResolve,
  });
  assert.equal(dry.dryRun, true);
  assert.equal(dry.plannedUpdatesCount, 3);
  assert.equal(dry.modifiedCount, 0);
  assert.equal(dry.pendingOwnerVerification.length, 2);
  assert.equal(updateCalls.length, 0);

  const applied = await repairQuoteLegacySpecs({
    apply: true, confirmApply: true, connect: async () => {}, disconnect: async () => {}, models: { QuoteProduct: fakeModel }, resolveForm: fakeResolve,
  });
  assert.equal(applied.dryRun, false);
  assert.equal(applied.modifiedCount, 3);
  assert.equal(updateCalls[0].op.$set.specifications.warranty, '1 year');
  assert.equal('warranty' in updateCalls[1].op.$set.specifications, false);
  assert.equal(updateCalls[2].op.$set.specifications.warranty, '1 year');
  assert.equal(updateCalls[2].op.$set.specifications.resolution, '2-4mp');
  assert.deepEqual(updateCalls[2].op.$unset, { templateId: 1 });
});
