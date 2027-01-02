import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cloudinary = require('cloudinary').v2;
const mediaLifecycle = require('../src/services/mediaLifecycle.service.js');
const mediaController = require('../src/controllers/media.controller.js');
const About = require('../src/models/about.model.js');
const Blog = require('../src/models/blog.model.js');
const Category = require('../src/models/category.model.js');
const PendingMedia = require('../src/models/pendingMedia.model.js');
const QuoteCategory = require('../src/models/quoteCategory.model.js');
const QuoteProduct = require('../src/models/quoteProduct.model.js');
const Service = require('../src/models/service.model.js');
const Setting = require('../src/models/setting.model.js');

test('PR C retires legacy /admin/blog/upload route and controller duplicate', () => {
  const backendRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const adminRoutesSrc = fs.readFileSync(path.join(backendRoot, 'src/routes/admin.routes.js'), 'utf-8');
  const blogCtrlSrc = fs.readFileSync(path.join(backendRoot, 'src/controllers/blog.controller.js'), 'utf-8');
  assert.ok(!adminRoutesSrc.includes('/blog/upload'), 'Obsolete /admin/blog/upload route must be retired');
  assert.ok(!blogCtrlSrc.includes('uploadImage'), 'Obsolete blogController.uploadImage duplicate must be removed');
});

test('mediaLifecycle enforces pending upload ownership, failure retry safety, and abandoned orphan sweep', async () => {
  const destroyed = [];
  const store = new Map();
  const origUpload = cloudinary.uploader.upload_stream;
  const origDestroy = cloudinary.uploader.destroy;
  const origPending = [PendingMedia.updateOne, PendingMedia.findOne, PendingMedia.find, PendingMedia.deleteMany];
  const origExists = [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists, QuoteProduct.exists, QuoteCategory.exists];

  let failDestroyOnce = false;
  cloudinary.uploader.upload_stream = (_opts, cb) => ({
    end: () => cb(null, { secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/own-1.webp', public_id: 'servicedunia/services/own-1', width: 800, height: 600 }),
  });
  cloudinary.uploader.destroy = async (id) => {
    if (failDestroyOnce) { failDestroyOnce = false; throw new Error('Cloudinary 503'); }
    destroyed.push(id);
    return { result: 'ok' };
  };
  PendingMedia.updateOne = async (filter, update) => {
    if (!store.has(filter.public_id)) store.set(filter.public_id, update.$setOnInsert);
  };
  PendingMedia.findOne = async ({ public_id }) => store.get(public_id) || null;
  PendingMedia.find = (q) => ({
    sort: () => ({ limit: async () => [...store.values()].filter((d) => d.createdAt <= q.createdAt.$lte) }),
  });
  PendingMedia.deleteMany = async ({ public_id }) => {
    for (const id of public_id.$in) store.delete(id);
  };
  Service.exists = async (q) => JSON.stringify(q).includes('saved-concurrent');
  Category.exists = async () => null;
  Blog.exists = async () => null;
  About.exists = async () => null;
  Setting.exists = async () => null;
  QuoteProduct.exists = async () => null;
  QuoteCategory.exists = async () => null;

  try {
    const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(p) { this.body = p; return this; } };
    const cmsEditor = { _id: 'adm1', role: 'ADMIN', appRoles: [{ app: 'servicedunia', role: 'CMS_EDITOR' }] };
    const otherCmsEditor = { _id: 'adm2', role: 'ADMIN', appRoles: [{ app: 'servicedunia', role: 'CMS_EDITOR' }] };
    await mediaController.uploadImage(
      { file: { buffer: Buffer.from('x'), originalname: 'own.webp' }, body: { target: 'services' }, admin: cmsEditor },
      res,
      (e) => { if (e) throw e; },
    );
    assert.equal(store.get('servicedunia/services/own-1')?.uploadedBy, 'adm1');

    await assert.rejects(
      () => mediaLifecycle.deleteOrphanedMedia('servicedunia/services/own-1', otherCmsEditor),
      { status: 403 },
    );

    failDestroyOnce = true;
    const retryPending = await mediaLifecycle.deleteOrphanedMedia('servicedunia/services/own-1', cmsEditor);
    assert.deepEqual(retryPending, { deleted: false, reason: 'provider_error' });
    assert.equal(store.has('servicedunia/services/own-1'), true);

    await mediaLifecycle.registerPendingUpload({ public_id: 'servicedunia/services/saved-concurrent', target: 'services', actor: { _id: 'adm1', role: 'ADMIN' } });
    store.get('servicedunia/services/own-1').createdAt = new Date(Date.now() - 4 * 60 * 60 * 1000);
    store.get('servicedunia/services/saved-concurrent').createdAt = new Date(Date.now() - 4 * 60 * 60 * 1000);

    const sweep = await mediaLifecycle.cleanupAbandonedPendingMedia({ olderThanMs: 60 * 60 * 1000 });
    assert.equal(sweep.deletedCount, 1);
    assert.equal(sweep.skippedCount, 1);
    assert.deepEqual(destroyed, ['servicedunia/services/own-1']);
    assert.equal(store.size, 0);
  } finally {
    cloudinary.uploader.upload_stream = origUpload;
    cloudinary.uploader.destroy = origDestroy;
    [PendingMedia.updateOne, PendingMedia.findOne, PendingMedia.find, PendingMedia.deleteMany] = origPending;
    [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists, QuoteProduct.exists, QuoteCategory.exists] = origExists;
  }
});

test('mediaLifecycle protects active QuoteProduct and QuoteCategory images, shared refs, and updateProduct lifecycle', async () => {
  const quoteProductService = require('../src/services/quote/quoteProductAdmin.service.js');
  const DeviceBrand = require('../src/models/deviceBrand.model.js');
  const PublicationAuditLog = require('../src/models/publicationAuditLog.model.js');
  const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model.js');
  const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model.js');
  const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model.js');

  const destroyed = [];
  const pendingStore = new Map();
  const origDestroy = cloudinary.uploader.destroy;
  const origPending = [PendingMedia.find, PendingMedia.deleteMany];
  const origExists = [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists, QuoteProduct.exists, QuoteCategory.exists];
  const origQuote = [QuoteProduct.findById, QuoteCategory.find, DeviceBrand.findById, QuoteFormTemplate.find, QuoteMasterAttribute.find, QuoteMasterUnit.find, PublicationAuditLog.create];

  const activeProdId = 'servicedunia/quote-products/active-cam-1';
  const activeCatId = 'servicedunia/quote-categories/cctv-cat-1';
  const replacedProdId = 'servicedunia/quote-products/replaced-cam-old';
  const activeProdUrl = `https://res.cloudinary.com/demo/image/upload/v1/${activeProdId}.webp`;
  const activeCatUrl = `https://res.cloudinary.com/demo/image/upload/v1/${activeCatId}.webp`;
  const replacedProdUrl = `https://res.cloudinary.com/demo/image/upload/v1/${replacedProdId}.webp`;

  cloudinary.uploader.destroy = async (id) => {
    destroyed.push(id);
    return { result: 'ok' };
  };
  PendingMedia.find = (q) => ({
    sort: () => ({ limit: async () => [...pendingStore.values()].filter((d) => d.createdAt <= q.createdAt.$lte) }),
  });
  PendingMedia.deleteMany = async ({ public_id }) => {
    for (const id of public_id.$in) pendingStore.delete(id);
  };
  Service.exists = async () => null;
  Category.exists = async () => null;
  Blog.exists = async () => null;
  About.exists = async () => null;
  Setting.exists = async () => null;
  QuoteProduct.exists = async (q) => {
    const matchPid = q.$or?.some((c) => c['images.public_id'] === activeProdId);
    const matchUrl = q.$or?.some((c) => c['images.url'] instanceof RegExp && c['images.url'].test(activeProdUrl));
    return matchPid || matchUrl ? { _id: 'p1' } : null;
  };
  QuoteCategory.exists = async (q) =>
    q.imageUrl instanceof RegExp && q.imageUrl.test(activeCatUrl) ? { _id: 'c1' } : null;

  const oldCreatedAt = new Date(Date.now() - 4 * 60 * 60 * 1000);
  pendingStore.set(activeProdId, { public_id: activeProdId, createdAt: oldCreatedAt });
  pendingStore.set(activeCatId, { public_id: activeCatId, createdAt: oldCreatedAt });

  const prodDoc = {
    _id: '507f1f77bcf86cd799439091',
    name: 'Camera A',
    slug: 'camera-a',
    status: 'DRAFT',
    slugLocked: false,
    categoryIds: [],
    specifications: {},
    variants: [],
    relationships: [],
    discountType: 'none',
    discountValue: 0,
    mrpPaise: 0,
    offerPricePaise: 0,
    images: [{ _id: '507f1f77bcf86cd799439092', public_id: replacedProdId, url: replacedProdUrl, altText: 'Old', sortOrder: 0, isPrimary: true, rightsStatus: 'manual_upload', createdAt: new Date() }],
    set(k, v) { this[k] = v; },
    async save() { return this; },
    toObject() { return { ...this }; },
  };
  QuoteProduct.findById = async () => prodDoc;
  QuoteCategory.find = () => ({ select() { return this; }, sort() { return this; }, lean: async () => [] });
  DeviceBrand.findById = () => ({ lean: async () => null });
  QuoteFormTemplate.find = () => ({ lean: async () => [] });
  QuoteMasterAttribute.find = () => ({ lean: async () => [] });
  QuoteMasterUnit.find = () => ({ select() { return this; }, lean: async () => [] });
  PublicationAuditLog.create = async () => ({});

  try {
    assert.deepEqual(mediaLifecycle.extractPublicIds([{ url: activeCatUrl }]), [activeCatId]);
    const sweep = await mediaLifecycle.cleanupAbandonedPendingMedia({ olderThanMs: 60 * 60 * 1000 });
    assert.equal(sweep.deletedCount, 0);
    assert.equal(sweep.skippedCount, 2);
    assert.deepEqual(destroyed, []);
    assert.equal(pendingStore.size, 0);

    const updated = await quoteProductService.updateProduct(prodDoc._id, {
      images: [{ _id: '507f1f77bcf86cd799439093', public_id: activeProdId, url: activeProdUrl, altText: 'New', sortOrder: 0, isPrimary: true, rightsStatus: 'manual_upload' }],
    }, { _id: 'sa1', role: 'SUPER_ADMIN', email: 'sa@test.local' });
    assert.deepEqual(destroyed, [replacedProdId]);
    assert.equal(updated.images[0].public_id, activeProdId);
  } finally {
    cloudinary.uploader.destroy = origDestroy;
    [PendingMedia.find, PendingMedia.deleteMany] = origPending;
    [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists, QuoteProduct.exists, QuoteCategory.exists] = origExists;
    [QuoteProduct.findById, QuoteCategory.find, DeviceBrand.findById, QuoteFormTemplate.find, QuoteMasterAttribute.find, QuoteMasterUnit.find, PublicationAuditLog.create] = origQuote;
  }
});
