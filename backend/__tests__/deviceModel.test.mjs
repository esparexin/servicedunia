import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DeviceBrand = require('../src/models/deviceBrand.model.js');
const DeviceModel = require('../src/models/deviceModel.model.js');
const DeskConfig = require('../src/models/deskConfig.model.js');
const Blog = require('../src/models/blog.model.js');
const { bulkUpdatePublicationStatus } = require('../src/services/publication.service.js');
const deviceModelService = require('../src/services/deviceModel.service.js');
const blogService = require('../src/services/blog.service.js');
const { assertNoSlugConflict } = require('../src/services/slug.service.js');
const { DEFAULT_COMMON_PROBLEM_PRESETS } = require('../src/services/deskConfigDefaults.js');
const { HARDWARE_ARCHITECTURES, KNOWLEDGE_TOPICS, OS_PLATFORMS, PUBLICATION_ENTITY_TYPES } = require('../src/constants/index.js');

const SUPER_ADMIN_ACTOR = { _id: 'sa1', id: 'sa1', email: 'owner@servicedunia.test', role: 'SUPER_ADMIN' };
const ADMIN_ACTOR = { _id: 'adm1', id: 'adm1', email: 'staff@servicedunia.test', role: 'ADMIN' };

test('deviceModelService enforces DRAFT default, SUPER_ADMIN publication, scoped slug locking, and bulk audit log', async () => {
  const origBrandFindById = DeviceBrand.findById;
  const origDeskFindOne = DeskConfig.findOne;
  const origModelFindOne = DeviceModel.findOne;
  const origModelCreate = DeviceModel.create;
  const origModelFindById = DeviceModel.findById;

  const savedModels = new Map();
  const auditLogs = [];
  const appleBrand = {
    _id: 'brand-apple',
    name: 'Apple',
    slug: 'apple',
    publicStatus: 'PUBLISHED',
    modelFamilies: [{ name: 'MacBook Air', deviceTypes: ['MACBOOK'], commonIssues: [] }],
    deviceTypes: ['MACBOOK'],
  };

  DeviceBrand.findById = () => ({ select: async () => appleBrand });
  DeskConfig.findOne = () => ({ select: async () => ({ commonProblemPresets: DEFAULT_COMMON_PROBLEM_PRESETS }) });
  DeviceModel.findOne = async (filter) => {
    for (const doc of savedModels.values()) {
      if (filter.brand && doc.brand !== filter.brand) continue;
      if (filter.slug && doc.slug !== filter.slug) continue;
      if (filter._id?.$ne && doc._id === filter._id.$ne) continue;
      return doc;
    }
    return null;
  };
  DeviceModel.create = async (payload) => {
    const doc = {
      _id: `dm-${savedModels.size + 1}`,
      ...payload,
      populate: async () => doc,
      save: async () => doc,
    };
    savedModels.set(doc._id, doc);
    return doc;
  };
  DeviceModel.findById = (id) => {
    const doc = savedModels.get(id) || null;
    if (!doc) return Object.assign(Promise.resolve(null), { populate: async () => null });
    return Object.assign(Promise.resolve(doc), {
      populate: async () => {
        doc.brand = appleBrand;
        return doc;
      },
    });
  };

  try {
    await assert.rejects(
      () => deviceModelService.createModel(
        {
          brand: 'brand-apple',
          modelFamily: 'MacBook Air',
          modelName: 'MacBook Air (M1, 2020)',
          deviceType: 'MACBOOK',
          architecture: HARDWARE_ARCHITECTURES.APPLE_SILICON,
          modelIdentifiers: ['A2337', 'MacBookAir10,1'],
          commonSymptomKeys: ['no_power', 'display_damage'],
          status: 'PUBLISHED',
        },
        ADMIN_ACTOR,
      ),
      (err) => err.status === 403,
    );

    const created = await deviceModelService.createModel(
      {
        brand: 'brand-apple',
        modelFamily: 'MacBook Air',
        modelName: 'MacBook Air (M1, 2020)',
        deviceType: 'MACBOOK',
        architecture: HARDWARE_ARCHITECTURES.APPLE_SILICON,
        modelIdentifiers: ['A2337', 'MacBookAir10,1'],
        commonSymptomKeys: ['no_power', 'display_damage'],
      },
      ADMIN_ACTOR,
    );
    assert.equal(created.status, 'DRAFT');
    assert.equal(created.slug, 'macbook-air-m1-2020');
    assert.notEqual(created.slugLocked, true);

    await assert.rejects(
      () => deviceModelService.updateModelStatus(created._id, 'PUBLISHED', ADMIN_ACTOR),
      (err) => err.status === 403,
    );

    const published = await deviceModelService.updateModelStatus(created._id, 'PUBLISHED', SUPER_ADMIN_ACTOR);
    assert.equal(published.status, 'PUBLISHED');
    assert.equal(published.slugLocked, true);

    const docInStore = savedModels.get(created._id);
    docInStore.brand = 'brand-apple';
    await deviceModelService.updateModelStatus(created._id, 'ARCHIVED', SUPER_ADMIN_ACTOR);
    assert.equal(docInStore.slugLocked, true);

    await bulkUpdatePublicationStatus({
      Model: { findById: async () => docInStore },
      entityType: PUBLICATION_ENTITY_TYPES.DEVICE_MODEL,
      ids: [docInStore._id],
      status: 'PUBLISHED',
      actor: SUPER_ADMIN_ACTOR,
      titleField: 'modelName',
      auditModel: { create: async (entry) => { auditLogs.push(entry); return entry; } },
    });
    assert.equal(auditLogs.length, 1);
    assert.equal(auditLogs[0].entityType, PUBLICATION_ENTITY_TYPES.DEVICE_MODEL);
    assert.equal(auditLogs[0].nextStatus, 'PUBLISHED');
  } finally {
    DeviceBrand.findById = origBrandFindById;
    DeskConfig.findOne = origDeskFindOne;
    DeviceModel.findOne = origModelFindOne;
    DeviceModel.create = origModelCreate;
    DeviceModel.findById = origModelFindById;
  }
});

test('listPublicModels enforces parent PUBLISHED brand, excludes DRAFT/ARCHIVED, and supports bounded filters', async () => {
  const origBrandFind = DeviceBrand.find;
  const origModelFind = DeviceModel.find;
  const origCountDocs = DeviceModel.countDocuments;

  const capturedFilters = [];
  DeviceBrand.find = () => ({
    select: async () => [{ _id: 'b-dell', slug: 'dell' }, { _id: 'b-apple', slug: 'apple' }],
  });
  DeviceModel.find = (filter) => {
    capturedFilters.push(filter);
    const chain = {
      populate: () => chain,
      select: () => chain,
      sort: () => chain,
      skip: () => chain,
      limit: async () => [],
    };
    return chain;
  };
  DeviceModel.countDocuments = async () => 0;

  try {
    const hiddenBrandRes = await deviceModelService.listPublicModels({ brandSlug: 'unpublished-brand' });
    assert.deepEqual(hiddenBrandRes.items, []);
    assert.equal(capturedFilters.length, 0);

    await deviceModelService.listPublicModels({
      brandSlug: 'apple',
      architecture: HARDWARE_ARCHITECTURES.APPLE_SILICON,
      deviceType: 'MACBOOK',
      q: 'A2337',
      page: 2,
      limit: 12,
    });
    assert.equal(capturedFilters.length, 1);
    assert.equal(capturedFilters[0].status, 'PUBLISHED');
    assert.equal(capturedFilters[0].brand, 'b-apple');
    assert.equal(capturedFilters[0].architecture, HARDWARE_ARCHITECTURES.APPLE_SILICON);
    assert.equal(capturedFilters[0].deviceType, 'MACBOOK');
    assert.ok(Array.isArray(capturedFilters[0].$or));
  } finally {
    DeviceBrand.find = origBrandFind;
    DeviceModel.find = origModelFind;
    DeviceModel.countDocuments = origCountDocs;
  }
});

test('assertNoSlugConflict combines scopeFilter and soft-delete isDeleted check', async () => {
  const capturedQueries = [];
  const fakeModel = {
    schema: { path: (name) => (name === 'isDeleted' ? { instance: 'Boolean' } : null) },
    findOne: async (query) => {
      capturedQueries.push(query);
      return null;
    },
  };
  await assertNoSlugConflict({ Model: fakeModel, slug: 'latitude-5420', scopeFilter: { brand: 'b-dell' } });
  assert.equal(capturedQueries.length, 1);
  assert.equal(capturedQueries[0].brand, 'b-dell');
  assert.equal(capturedQueries[0].slug, 'latitude-5420');
  assert.deepEqual(capturedQueries[0].isDeleted, { $in: [false, true] });
});

test('blogService.listPublicPaginated filters strictly within PUBLISHED articles by topic, os, brand, symptom, and q', async () => {
  const origFind = Blog.find;
  const origCount = Blog.countDocuments;
  const captured = [];

  Blog.find = (filter) => {
    captured.push(filter);
    const chain = { sort: () => chain, skip: () => chain, limit: async () => [] };
    return chain;
  };
  Blog.countDocuments = async () => 0;

  try {
    await blogService.listPublicPaginated({
      topic: KNOWLEDGE_TOPICS.DATA_RECOVERY,
      os: OS_PLATFORMS.MACOS,
      brand: 'apple',
      symptom: 'data_loss',
      q: 'APFS',
      page: 1,
      limit: 20,
    });
    assert.equal(captured.length, 1);
    assert.equal(captured[0].status, 'PUBLISHED');
    assert.equal(captured[0].topic, KNOWLEDGE_TOPICS.DATA_RECOVERY);
    assert.equal(captured[0].osPlatforms, OS_PLATFORMS.MACOS);
    assert.ok(Array.isArray(captured[0].$and));
    assert.ok(Array.isArray(captured[0].$or));
  } finally {
    Blog.find = origFind;
    Blog.countDocuments = origCount;
  }
});
