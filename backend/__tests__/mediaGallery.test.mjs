import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cloudinary = require('cloudinary').v2;
const {
  mapAboutDto,
  mapBlogDto,
  mapCategoryDto,
  mapServiceDto,
  mapSiteSettingsDto,
} = require('../src/mappers/content.mapper.js');
const imageService = require('../src/services/image.service.js');
const mediaLifecycle = require('../src/services/mediaLifecycle.service.js');
const mediaController = require('../src/controllers/media.controller.js');
const serviceService = require('../src/services/service.service.js');
const blogService = require('../src/services/blog.service.js');
const About = require('../src/models/about.model.js');
const Blog = require('../src/models/blog.model.js');
const Category = require('../src/models/category.model.js');
const Service = require('../src/models/service.model.js');
const Setting = require('../src/models/setting.model.js');
const {
  buildAboutImagePatch,
  buildBlogImagePatch,
  buildServiceImagePatch,
} = require('../src/scripts/migrateMediaGalleries.js');

test('content.mapper enforces Schema.parse symmetry, strips nullish optional fields, and sorts images', () => {
  const service = mapServiceDto({
    _id: '650000000000000000000001',
    title: 'Laptop Screen Replacement',
    slug: 'laptop-screen-replacement-macherla',
    category: { _id: '650000000000000000000002', name: 'Laptop Repair', slug: 'laptop-repair', status: 'PUBLISHED' },
    shortDescription: null,
    description: null,
    price: null,
    isPopular: true,
    status: 'PUBLISHED',
    seoTitle: null,
    seoDescription: null,
    images: [
      { public_id: 'servicedunia/services/two', secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/two.webp', alt: 'Second photo', order: 2 },
      { public_id: 'servicedunia/services/one', secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/one.webp', alt: 'First photo', order: 0, width: 1200, height: 800 },
    ],
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
  });

  assert.equal(service.images.length, 2);
  assert.equal(service.images[0].alt, 'First photo');
  assert.equal(service.images[1].order, 1);
  assert.equal(service.shortDescription, '');
  assert.equal('seo' in service, false);

  const blog = mapBlogDto({
    _id: '650000000000000000000010',
    title: 'Battery Care',
    slug: 'battery-care',
    content: 'Keep vents clear.',
    image: 'https://res.cloudinary.com/demo/image/upload/v12/servicedunia/blogs/bat.jpg',
    imageAlt: null,
    quickAnswer: null,
    status: 'PUBLISHED',
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
  });

  assert.equal(blog.images.length, 1);
  assert.equal(blog.images[0].public_id, 'servicedunia/blogs/bat');
  assert.equal(blog.quickAnswer, undefined);

  const category = mapCategoryDto({
    _id: '650000000000000000000002',
    name: 'Laptop Repair',
    slug: 'laptop-repair',
    description: null,
    icon: null,
    status: 'PUBLISHED',
  });
  assert.equal(category.description, '');
  assert.equal(category.images, undefined);

  assert.equal(mapAboutDto(null), null);
  const about = mapAboutDto({ description: 'Trusted repair', mission: null, status: 'PUBLISHED' });
  assert.equal(about.mission, undefined);

  const settings = mapSiteSettingsDto({
    brandName: 'ServiceDunia',
    gtmId: null,
    heroGallery: [
      { secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/hero.webp', alt: 'Bench in Macherla', order: 0 },
    ],
  });
  assert.equal(settings.gtmId, undefined);
  assert.equal(settings.heroGallery.length, 1);
});

test('image.service and mediaLifecycle preserve shared references and delete only unreferenced stale assets', async () => {
  assert.equal(imageService.resolveMediaFolder('hero'), 'servicedunia/hero');
  assert.equal(imageService.resolveMediaFolder('services'), 'servicedunia/services');
  assert.equal(imageService.sanitizeFilenameHint('MacBook Screen Repair!'), 'macbook-screen-repair');
  assert.equal(
    imageService.extractCloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/v123/servicedunia/services/img.webp'),
    'servicedunia/services/img',
  );

  const destroyed = [];
  const origDestroy = cloudinary.uploader.destroy;
  const origExists = [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists];
  cloudinary.uploader.destroy = async (id) => {
    destroyed.push(id);
    return { result: 'ok' };
  };
  Service.exists = async (q) => JSON.stringify(q).includes('shared-1');
  Category.exists = async () => null;
  Blog.exists = async () => null;
  About.exists = async () => null;
  Setting.exists = async () => null;

  try {
    await mediaLifecycle.cleanupStaleGalleryAssets(
      [{ public_id: 'keep-1' }, { public_id: 'shared-1' }, { public_id: 'drop-1' }],
      [{ public_id: 'keep-1' }],
    );
    assert.deepEqual(destroyed, ['drop-1']);

    const skippedOrphan = await mediaLifecycle.deleteOrphanedMedia('servicedunia/services/shared-1', { role: 'ADMIN', appRoles: [{ app: 'servicedunia', role: 'CMS_EDITOR' }] });
    assert.deepEqual(skippedOrphan, { deleted: false, reason: 'referenced' });
    await assert.rejects(() => mediaLifecycle.deleteOrphanedMedia('servicedunia/hero/h1', { role: 'ADMIN' }), { status: 403 });
    await assert.rejects(() => mediaLifecycle.deleteOrphanedMedia('servicedunia/services/shared-1', { role: 'ADMIN', appRoles: [] }), { status: 403 });
  } finally {
    cloudinary.uploader.destroy = origDestroy;
    [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists] = origExists;
  }
});

test('media.controller enforces SUPER_ADMIN for hero/locations uploads and validates response DTO', async () => {
  const origUpload = cloudinary.uploader.upload_stream;
  cloudinary.uploader.upload_stream = (_opts, cb) => ({
    end: () => cb(null, { secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/hero.webp', public_id: 'servicedunia/hero/h1', width: 1200, height: 800 }),
  });

  try {
    const res = {
      statusCode: 200,
      body: null,
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.body = payload; return this; },
    };

    let forbiddenErr = null;
    await mediaController.uploadImage(
      { file: { buffer: Buffer.from('x'), originalname: 'hero.webp' }, body: { target: 'hero' }, admin: { role: 'ADMIN' } },
      res,
      (err) => { forbiddenErr = err; },
    );
    assert.equal(forbiddenErr.status, 403);

    await mediaController.uploadImage(
      { file: { buffer: Buffer.from('x'), originalname: 'hero.webp' }, body: { target: 'hero', filename: 'macherla-bench' }, admin: { role: 'SUPER_ADMIN' } },
      res,
      (err) => { if (err) throw err; },
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.public_id, 'servicedunia/hero/h1');
    assert.equal(res.body.data.width, 1200);
  } finally {
    cloudinary.uploader.upload_stream = origUpload;
  }
});

test('migration helpers build canonical gallery arrays safely without overwriting existing galleries', () => {
  const svcPatch = buildServiceImagePatch({
    title: 'Display Repair',
    image: { public_id: 'p1', secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/p1.jpg' },
  });
  assert.equal(svcPatch.length, 1);
  assert.equal(svcPatch[0].public_id, 'p1');
  assert.equal(buildServiceImagePatch({ images: svcPatch, image: { secure_url: 'https://x.com/a.jpg' } }), null);

  const blogPatch = buildBlogImagePatch({ title: 'SSD Guide', image: 'https://res.cloudinary.com/demo/image/upload/v2/servicedunia/blogs/ssd.webp' });
  assert.equal(blogPatch[0].public_id, 'servicedunia/blogs/ssd');
  assert.equal(buildAboutImagePatch({ image: 'https://res.cloudinary.com/demo/image/upload/v2/about.jpg' }).length, 1);
  const dbSrc = fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/config/db.js'), 'utf-8');
  assert.ok(dbSrc.includes('ignoreUndefined: true'));
});

test('service.update and blog.updateBlog sync legacy image fields and clean up replaced Cloudinary assets', async () => {
  const destroyed = [];
  const origDestroy = cloudinary.uploader.destroy;
  const origFindService = Service.findById;
  const origFindBlog = Blog.findById;
  const origExists = [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists];

  cloudinary.uploader.destroy = async (id) => { destroyed.push(id); return { result: 'ok' }; };
  Category.exists = async () => null;
  About.exists = async () => null;
  Setting.exists = async () => null;

  const svcDoc = {
    _id: '650000000000000000000001',
    title: 'Screen Repair',
    slug: 'screen-repair',
    status: 'DRAFT',
    image: { public_id: 'servicedunia/services/old-svc', secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/servicedunia/services/old-svc.jpg' },
    images: [],
    async save() { return this; },
    async populate() { return this; },
  };
  Service.findById = async () => svcDoc;
  Service.exists = async (q) => JSON.stringify(q).includes(svcDoc.image?.public_id || '__none__');

  const blogDoc = {
    _id: '650000000000000000000002',
    title: 'SSD Care',
    slug: 'ssd-care',
    status: 'DRAFT',
    image: 'https://res.cloudinary.com/demo/image/upload/v1/servicedunia/blogs/old-blog.jpg',
    images: [],
    async save() { return this; },
  };
  Blog.findById = async () => blogDoc;
  Blog.exists = async (q) => JSON.stringify(q).includes('old-blog') && blogDoc.image.includes('old-blog');

  try {
    await serviceService.update(
      svcDoc._id,
      { images: [{ public_id: 'servicedunia/services/new-svc', secure_url: 'https://res.cloudinary.com/demo/image/upload/v2/servicedunia/services/new-svc.webp', alt: 'New screen photo', order: 0 }] },
      { role: 'ADMIN' },
    );
    assert.equal(svcDoc.image.public_id, 'servicedunia/services/new-svc');
    assert.ok(destroyed.includes('servicedunia/services/old-svc'));

    await blogService.updateBlog(
      blogDoc._id,
      { images: [{ public_id: 'servicedunia/blogs/new-blog', secure_url: 'https://res.cloudinary.com/demo/image/upload/v2/servicedunia/blogs/new-blog.webp', alt: 'New blog photo', order: 0 }] },
      { role: 'ADMIN' },
    );
    assert.ok(blogDoc.image.includes('new-blog'));
    assert.equal(blogDoc.imageAlt, 'New blog photo');
    assert.ok(destroyed.includes('servicedunia/blogs/old-blog'));
  } finally {
    cloudinary.uploader.destroy = origDestroy;
    Service.findById = origFindService;
    Blog.findById = origFindBlog;
    [Service.exists, Category.exists, Blog.exists, About.exists, Setting.exists] = origExists;
  }
});
