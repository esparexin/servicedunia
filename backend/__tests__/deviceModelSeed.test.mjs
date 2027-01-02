import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { seedLaunchCatalogue } = require('../src/scripts/seedLaunchCatalogue.js');
const { VERIFIED_DEVICE_MODELS_SEED } = require('../src/scripts/data/serviceduniaVerifiedModelsData.js');
const { DEFAULT_DEVICE_BRANDS } = require('../src/services/defaultBrandsData.js');
const { DEFAULT_COMMON_PROBLEM_PRESETS, buildBrandSlug } = require('../src/services/deskConfigDefaults.js');

function makeFindOneCreateStore(items) {
  return {
    findOne(query) {
      const found = items.find((item) => Object.entries(query).every(([k, v]) => item[k] === v));
      const promise = Promise.resolve(found || null);
      promise.select = async () => found || null;
      return promise;
    },
    async create(doc) {
      const saved = { _id: `id-${items.length + 1}`, ...doc };
      items.push(saved);
      return saved;
    },
  };
}

test('VERIFIED_DEVICE_MODELS_SEED uses valid SSOT references and seedLaunchCatalogue seeds them idempotently as DRAFT', async () => {
  const brandSlugs = new Set(DEFAULT_DEVICE_BRANDS.map((b) => buildBrandSlug(b.name)));
  const familiesByBrand = new Map(
    DEFAULT_DEVICE_BRANDS.map((b) => [buildBrandSlug(b.name), new Set((b.modelFamilies || []).map((mf) => mf.name))]),
  );
  const presetKeys = new Set(DEFAULT_COMMON_PROBLEM_PRESETS.map((p) => p.key));

  const seenScoped = new Set();
  for (const m of VERIFIED_DEVICE_MODELS_SEED) {
    assert.ok(brandSlugs.has(m.brandSlug), `Unknown brandSlug: ${m.brandSlug}`);
    assert.ok(familiesByBrand.get(m.brandSlug)?.has(m.modelFamily), `Unknown family ${m.modelFamily} on ${m.brandSlug}`);
    const scopedKey = `${m.brandSlug}:${m.slug}`;
    assert.ok(!seenScoped.has(scopedKey), `Duplicate model seed slug: ${scopedKey}`);
    seenScoped.add(scopedKey);
    assert.ok(Array.isArray(m.verificationSources) && m.verificationSources.length > 0, `Missing verification source on ${m.slug}`);
    assert.ok(m.lastVerifiedAt, `Missing lastVerifiedAt on ${m.slug}`);
    for (const sk of m.commonSymptomKeys || []) {
      assert.ok(presetKeys.has(sk), `Unknown symptomKey ${sk} on ${m.slug}`);
    }
  }

  const drySummary = await seedLaunchCatalogue({ dryRun: true });
  assert.equal(drySummary.modelsPrepared, VERIFIED_DEVICE_MODELS_SEED.length);

  const brands = [];
  const createdModels = [];
  const cats = [];
  const svcs = [];
  const blogs = [];
  const mockModels = {
    Admin: { findOne: () => ({ select: async () => ({ _id: 'a1' }) }), create: async () => {} },
    Setting: { findOne: async () => ({ _id: 's1' }), create: async () => {} },
    DeviceBrand: makeFindOneCreateStore(brands),
    DeviceModel: makeFindOneCreateStore(createdModels),
    Category: makeFindOneCreateStore(cats),
    Service: makeFindOneCreateStore(svcs),
    Blog: makeFindOneCreateStore(blogs),
  };

  const firstRun = await seedLaunchCatalogue({ models: mockModels, connect: async () => {}, disconnect: async () => {} });
  assert.equal(firstRun.modelsCreated, VERIFIED_DEVICE_MODELS_SEED.length);
  assert.equal(firstRun.modelsSkipped, 0);
  assert.ok(createdModels.every((m) => m.status === 'DRAFT'));
  assert.ok(brands.some((b) => b.slug === 'apple' && b.repairProfile?.commonIssues?.length > 0));
  assert.ok(svcs.some((s) => s.slug === 'laptop-ram-ssd-storage-upgrade-macherla' && s.technicalGuide?.possibleCauses?.length > 0));

  const secondRun = await seedLaunchCatalogue({ models: mockModels, connect: async () => {}, disconnect: async () => {} });
  assert.equal(secondRun.modelsCreated, 0);
  assert.equal(secondRun.modelsSkipped, VERIFIED_DEVICE_MODELS_SEED.length);
});
