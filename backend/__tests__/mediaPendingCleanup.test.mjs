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
  const origExists = [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists];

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

  try {
    const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(p) { this.body = p; return this; } };
    await mediaController.uploadImage(
      { file: { buffer: Buffer.from('x'), originalname: 'own.webp' }, body: { target: 'services' }, admin: { _id: 'adm1', role: 'ADMIN' } },
      res,
      (e) => { if (e) throw e; },
    );
    assert.equal(store.get('servicedunia/services/own-1')?.uploadedBy, 'adm1');

    await assert.rejects(
      () => mediaLifecycle.deleteOrphanedMedia('servicedunia/services/own-1', { _id: 'adm2', role: 'ADMIN' }),
      { status: 403 },
    );

    failDestroyOnce = true;
    const retryPending = await mediaLifecycle.deleteOrphanedMedia('servicedunia/services/own-1', { _id: 'adm1', role: 'ADMIN' });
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
    [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists] = origExists;
  }
});
