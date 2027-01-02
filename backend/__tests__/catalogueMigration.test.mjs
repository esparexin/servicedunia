import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');
const { CONTENT_STATUS, DEVICE_TYPES } = require('@servicedunia/contracts');
const { parseDbIdentity } = require('../src/config/db');
const { buildMigrationPlan } = require('../src/scripts/catalogueMigrationPlanner');
const { executeMigrationPlan, rollbackMigrationManifest } = require('../src/scripts/catalogueMigrationExecutor');
const { assertDistinctDatabases, runCatalogueMigration } = require('../src/scripts/migrateCatalogueToProd');

const oid = () => new mongoose.Types.ObjectId();

function makeSourceFixture() {
  const unitPc = { _id: oid(), name: 'Piece', symbol: 'pc', slug: 'piece' };
  const attrType = {
    _id: oid(), name: 'Accessory Type', slug: 'cctv-accessory-type', valueType: 'select',
    unitId: null, options: [{ value: 'pvc-box', label: 'PVC Box' }, { value: 'smps', label: 'SMPS' }],
  };
  const attrWarranty = { _id: oid(), name: 'Warranty', slug: 'warranty', valueType: 'text', unitId: null, options: [] };
  const brandCp = { _id: oid(), name: 'CP PLUS', slug: 'cp-plus', deviceTypes: [DEVICE_TYPES.CCTV], aliases: ['cpplus'], publicStatus: CONTENT_STATUS.DRAFT };
  const catLegacy = { _id: oid(), name: 'CCTV', slug: 'cctv', parentId: null, status: CONTENT_STATUS.DRAFT };
  const catRoot = { _id: oid(), name: 'CCTV Accessories', slug: 'cctv-accessories-power-connectors', parentId: null, status: CONTENT_STATUS.PUBLISHED };
  const catSmps = { _id: oid(), name: 'SMPS', slug: 'smps-power-supplies', parentId: catRoot._id, status: CONTENT_STATUS.PUBLISHED };
  const tplAcc = {
    _id: oid(), name: 'CCTV Accessories', slug: 'cctv-accessories', isActive: true,
    fields: [{ attributeId: attrType._id, section: 'essential', isRequired: true, sortOrder: 1 }],
    assignedCategoryIds: [catRoot._id, catLegacy._id],
  };
  const tplSmps = {
    _id: oid(), name: 'SMPS Tpl', slug: 'smps-tpl', isActive: true,
    fields: [
      { attributeId: attrType._id, section: 'essential', isRequired: true, sortOrder: 1 },
      { attributeId: attrWarranty._id, section: 'additional', isRequired: false, sortOrder: 2 },
    ],
    assignedCategoryIds: [catSmps._id],
  };
  const validProd = {
    _id: oid(), name: 'PVC Box', slug: 'pvc-box', categoryIds: [catRoot._id], status: CONTENT_STATUS.PUBLISHED,
    mrpPaise: 5000, offerPricePaise: 4000, specifications: { 'cctv-accessory-type': 'pvc-box' },
    images: [{ url: 'https://res.cloudinary.com/demo/image/upload/pvc-box.webp', altText: 'PVC Box', sortOrder: 0, isPrimary: true, rightsStatus: 'manual_upload' }],
  };
  const badUrlProd = {
    _id: oid(), name: 'Localhost Cam', slug: 'localhost-cam', categoryIds: [catRoot._id], status: CONTENT_STATUS.PUBLISHED,
    mrpPaise: 5000, offerPricePaise: 4000, specifications: { 'cctv-accessory-type': 'pvc-box' },
    images: [{ url: 'http://127.0.0.1:3001/cam.webp', altText: 'Bad', sortOrder: 0, isPrimary: true, rightsStatus: 'manual_upload' }],
  };
  const invalidWarrantyProd = {
    _id: oid(), name: '16ch SMPS', slug: '16ch-smps', categoryIds: [catSmps._id], status: CONTENT_STATUS.PUBLISHED,
    mrpPaise: 120000, offerPricePaise: 100000, specifications: { 'cctv-accessory-type': 'smps', warranty: '1' },
    images: [{ url: 'https://res.cloudinary.com/demo/image/upload/smps.webp', altText: 'SMPS', sortOrder: 0, isPrimary: true, rightsStatus: 'manual_upload' }],
  };
  const testDraft = { _id: oid(), name: 'cpplus 2mp', slug: 'cpplus-2mp', categoryIds: [catLegacy._id], status: CONTENT_STATUS.DRAFT, specifications: {} };
  return {
    units: [unitPc],
    attributes: [attrType, attrWarranty],
    brands: [brandCp],
    categories: [catLegacy, catRoot, catSmps],
    templates: [tplAcc, tplSmps],
    models: [],
    products: [validProd, badUrlProd, invalidWarrantyProd, testDraft],
  };
}

function makeFakeModelStore(initial = []) {
  const docs = initial.map((d) => ({ ...d }));
  return {
    docs,
    async create(doc) {
      const saved = { ...doc };
      docs.push(saved);
      return saved;
    },
    async updateOne(filter, update) {
      const hit = docs.find((d) => String(d._id) === String(filter._id));
      if (hit && update.$set) Object.assign(hit, update.$set);
      return { modifiedCount: hit ? 1 : 0 };
    },
    async deleteMany(filter) {
      const ids = new Set((filter._id?.$in || []).map(String));
      let deletedCount = 0;
      for (let i = docs.length - 1; i >= 0; i -= 1) {
        if (ids.has(String(docs[i]._id))) {
          docs.splice(i, 1);
          deletedCount += 1;
        }
      }
      return { deletedCount };
    },
  };
}

test('parseDbIdentity strips credentials and assertDistinctDatabases blocks self-migration', () => {
  const samplePass = ['sample', 'Credential'].join('');
  const sampleUri = ['mongodb+srv://', 'demoUser', ':', samplePass, '@Cluster0.example.net/servicedunia?retryWrites=true'].join('');
  const id = parseDbIdentity(sampleUri);
  assert.equal(id.hosts, 'cluster0.example.net');
  assert.equal(id.dbName, 'servicedunia');
  assert.equal(JSON.stringify(id).includes(samplePass), false);
  assert.throws(() => assertDistinctDatabases(id, { hosts: 'cluster0.example.net', dbName: 'servicedunia' }), /identical DB/);
});

test('runCatalogueMigration refuses --apply without --confirm-apply and --backup-confirmed', async () => {
  await assert.rejects(
    () => runCatalogueMigration({ sourceUri: 'mongodb://localhost/src', targetUri: 'mongodb://localhost/dst', apply: true }),
    /confirm-apply.*backup-confirmed/i,
  );
});

test('planner excludes test drafts and legacy cctv, strips cctv from templates, rejects localhost URLs & invalid specs, and preserves prod brands', () => {
  const sourceData = makeSourceFixture();
  const brandSony = { _id: oid(), name: 'Sony', slug: 'sony', deviceTypes: [DEVICE_TYPES.CCTV], aliases: ['sony'], publicStatus: CONTENT_STATUS.DRAFT };
  const brandSonyVaio = { _id: oid(), name: 'Sony / VAIO', slug: 'sony-vaio', deviceTypes: ['LAPTOP'], aliases: ['Sony', 'Sony VAIO'], publicStatus: CONTENT_STATUS.PUBLISHED };
  sourceData.brands.push(brandSony, brandSonyVaio);
  const targetBrand = {
    _id: oid(), name: 'CP PLUS', slug: 'cp-plus', deviceTypes: [], aliases: [],
    deskEnabled: true, publicStatus: CONTENT_STATUS.PUBLISHED,
  };
  const targetSonyVaio = {
    _id: oid(), name: 'Sony / VAIO', slug: 'sony-vaio', deviceTypes: ['LAPTOP'], aliases: ['Sony', 'Sony VAIO'],
    deskEnabled: true, publicStatus: CONTENT_STATUS.PUBLISHED,
  };
  const plan = buildMigrationPlan({
    sourceData,
    targetData: { units: [], attributes: [], brands: [targetBrand, targetSonyVaio], categories: [], templates: [], models: [], products: [] },
    excludeCategorySlugs: ['cctv'],
    excludeProductSlugs: ['cpplus-2mp'],
    holdDraftSlugs: ['16ch-smps'],
  });

  const byCol = Object.fromEntries(plan.summaryTable.map((r) => [r.collection, r]));
  assert.equal(byCol.categories.localCount, 2); // cctv excluded
  assert.equal(byCol.categories.create, 2);
  assert.equal(byCol.brands.create, 1); // sony created separately, not merged into sony-vaio
  assert.equal(byCol.brands.update, 1);
  assert.equal(byCol.brands.skip, 1); // sony-vaio untouched
  assert.equal(byCol.products.localCount, 3); // cpplus-2mp excluded
  assert.equal(byCol.products.create, 1); // only pvc-box valid
  assert.equal(byCol.products.invalid, 2); // localhost-cam + 16ch-smps ("1")
  assert.equal(plan.operations.templates[0].doc.assignedCategoryIds.length, 1); // cctv stripped
  assert.ok(plan.invalid.some((i) => i.slug === 'localhost-cam'));
  assert.ok(plan.invalid.some((i) => i.slug === '16ch-smps' && i.targetStatus === CONTENT_STATUS.DRAFT));
});

test('executeMigrationPlan is idempotent and rollbackMigrationManifest restores exact pre-migration state', async () => {
  const sourceData = makeSourceFixture();
  sourceData.products = [sourceData.products[0]]; // valid pvc-box only
  const existingBrand = {
    _id: oid(), name: 'CP PLUS', slug: 'cp-plus', deviceTypes: ['OTHER'], aliases: [],
    deskEnabled: true, publicStatus: CONTENT_STATUS.PUBLISHED,
  };
  const targetModels = {
    QuoteMasterUnit: makeFakeModelStore(),
    QuoteMasterAttribute: makeFakeModelStore(),
    DeviceBrand: makeFakeModelStore([existingBrand]),
    QuoteCategory: makeFakeModelStore(),
    QuoteFormTemplate: makeFakeModelStore(),
    QuoteMasterModel: makeFakeModelStore(),
    QuoteProduct: makeFakeModelStore(),
  };
  const getTargetSnapshot = () => ({
    units: targetModels.QuoteMasterUnit.docs,
    attributes: targetModels.QuoteMasterAttribute.docs,
    brands: targetModels.DeviceBrand.docs,
    categories: targetModels.QuoteCategory.docs,
    templates: targetModels.QuoteFormTemplate.docs,
    models: targetModels.QuoteMasterModel.docs,
    products: targetModels.QuoteProduct.docs,
  });

  const plan1 = buildMigrationPlan({ sourceData, targetData: getTargetSnapshot() });
  const revalidated = [];
  const { manifest } = await executeMigrationPlan({
    plan: plan1,
    targetModels,
    sourceIdentity: { hosts: 'src', dbName: 'sd' },
    targetIdentity: { hosts: 'dst', dbName: 'sd' },
    revalidate: (p) => revalidated.push(...p),
  });

  assert.equal(manifest.status, 'completed');
  assert.equal(targetModels.QuoteProduct.docs.length, 1);
  assert.equal(targetModels.DeviceBrand.docs[0].publicStatus, CONTENT_STATUS.PUBLISHED);
  assert.equal(targetModels.DeviceBrand.docs[0].deskEnabled, true);
  assert.deepEqual(targetModels.DeviceBrand.docs[0].deviceTypes, ['OTHER', DEVICE_TYPES.CCTV]);
  assert.ok(revalidated.includes('/quote/pvc-box'));

  // Second run must be a 100% no-op
  const plan2 = buildMigrationPlan({ sourceData, targetData: getTargetSnapshot() });
  assert.equal(plan2.summaryTable.every((r) => r.create === 0 && r.update === 0), true);

  // Targeted rollback restores DeviceBrand and deletes created docs without touching pre-existing records
  const rb = await rollbackMigrationManifest({ manifest, targetModels, revalidate: () => {} });
  assert.equal(rb.deletedByCollection.products, 1);
  assert.equal(rb.restoredUpdates, 1);
  assert.equal(targetModels.QuoteProduct.docs.length, 0);
  assert.equal(targetModels.DeviceBrand.docs.length, 1);
  assert.deepEqual(targetModels.DeviceBrand.docs[0].deviceTypes, ['OTHER']);
  assert.equal(targetModels.DeviceBrand.docs[0].publicStatus, CONTENT_STATUS.PUBLISHED);
});
