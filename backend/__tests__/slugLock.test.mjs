import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { ERROR_CODES } = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES, ROLES } = require('../src/constants');
const Blog = require('../src/models/blog.model.js');
const Category = require('../src/models/category.model.js');
const Service = require('../src/models/service.model.js');
const DeviceBrand = require('../src/models/deviceBrand.model.js');
const blogService = require('../src/services/blog.service.js');
const categoryService = require('../src/services/category.service.js');
const serviceService = require('../src/services/service.service.js');
const deskConfigService = require('../src/services/deskConfig.service.js');
const publicationService = require('../src/services/publication.service.js');
const settingService = require('../src/services/setting.service.js');
const slugService = require('../src/services/slug.service.js');
const errorHandler = require('../src/middlewares/error.middleware.js');

const SUPER_ADMIN = { _id: 'sa-1', email: 'owner@servicedunia.com', role: ROLES.SUPER_ADMIN };
const ADMIN = { _id: 'adm-1', email: 'staff@servicedunia.com', role: ROLES.ADMIN };

test('slugService rejects invalid titles and duplicate slugs with structured 400/409 errors', async () => {
  assert.throws(
    () => slugService.generateCanonicalSlug('---!!!---', { fieldName: 'title' }),
    (err) => err.status === 400 && err.code === ERROR_CODES.VALIDATION_ERROR && Boolean(err.fieldErrors?.title),
  );

  const origBlogFindOne = Blog.findOne;
  Blog.findOne = async () => ({ _id: 'existing-blog', slug: 'laptop-no-power' });
  try {
    await assert.rejects(
      () => blogService.createBlog({ title: 'Laptop No Power!', content: 'Guide body' }, ADMIN),
      (err) => err.status === 409 && err.code === ERROR_CODES.CONFLICT && Boolean(err.fieldErrors?.slug),
    );
  } finally {
    Blog.findOne = origBlogFindOne;
  }
});

test('Blog slug updates in never-published DRAFT, then locks permanently across publish, unpublish, archive, and republish', async () => {
  const origFindById = Blog.findById;
  const origFindOne = Blog.findOne;
  const blogDoc = new Blog({
    title: 'Initial Draft Guide',
    slug: 'initial-draft-guide',
    content: 'Safe diagnostic checklist.',
    status: CONTENT_STATUS.DRAFT,
    slugLocked: false,
  });
  blogDoc.save = async function () {
    await this.validate();
    return this;
  };

  Blog.findById = async () => blogDoc;
  Blog.findOne = async () => null;
  try {
    await blogService.updateBlog(blogDoc._id, { title: 'Renamed Draft Guide' }, ADMIN);
    assert.equal(blogDoc.slug, 'renamed-draft-guide');
    assert.equal(blogDoc.slugLocked, false);

    await blogService.updateBlogStatus(blogDoc._id, CONTENT_STATUS.PUBLISHED, SUPER_ADMIN);
    assert.equal(blogDoc.status, CONTENT_STATUS.PUBLISHED);
    assert.equal(blogDoc.slugLocked, true);

    await blogService.updateBlog(blogDoc._id, { title: 'Updated Published Guide Title' }, SUPER_ADMIN);
    assert.equal(blogDoc.slug, 'renamed-draft-guide');
    assert.equal(blogDoc.seo.canonicalUrl, '/blog/renamed-draft-guide');

    await blogService.updateBlogStatus(blogDoc._id, CONTENT_STATUS.DRAFT, SUPER_ADMIN);
    assert.equal(blogDoc.slugLocked, true);
    await blogService.updateBlog(blogDoc._id, { title: 'Edited After Unpublish' }, ADMIN);
    assert.equal(blogDoc.slug, 'renamed-draft-guide');

    await blogService.updateBlogStatus(blogDoc._id, CONTENT_STATUS.ARCHIVED, SUPER_ADMIN);
    await blogService.updateBlogStatus(blogDoc._id, CONTENT_STATUS.PUBLISHED, SUPER_ADMIN);
    assert.equal(blogDoc.slug, 'renamed-draft-guide');

    await assert.rejects(
      () => blogService.updateBlog(blogDoc._id, { slug: 'different-url-slug' }, SUPER_ADMIN),
      (err) => err.status === 409 && err.code === ERROR_CODES.CONFLICT && Boolean(err.fieldErrors?.slug),
    );
  } finally {
    Blog.findById = origFindById;
    Blog.findOne = origFindOne;
  }
});

test('Mongoose attachSlugLock blocks direct slug mutation after document init when previously published', async () => {
  const hydrated = Blog.hydrate({
    _id: '507f1f77bcf86cd799439021',
    title: 'NVMe Recovery',
    slug: 'nvme-recovery',
    content: 'Keep drive read-only.',
    status: CONTENT_STATUS.ARCHIVED,
    slugLocked: true,
    seo: { metaTitle: 'NVMe Recovery', metaDescription: 'Read-only recovery guide.', canonicalUrl: '/blog/nvme-recovery' },
  });
  hydrated.slug = 'changed-nvme-recovery';
  hydrated.slugLocked = false;

  await assert.rejects(
    () => hydrated.validate(),
    (err) => err.status === 409 && err.code === ERROR_CODES.CONFLICT && Boolean(err.fieldErrors?.slug),
  );
  assert.equal(hydrated.slugLocked, true);

  const brandJson = new DeviceBrand({ name: 'Dell', slug: 'dell', deviceTypes: ['LAPTOP'], publicStatus: 'PUBLISHED', slugLocked: true }).toJSON();
  assert.equal('slugLocked' in brandJson, false);
  const blogJson = hydrated.toJSON();
  assert.equal('slugLocked' in blogJson, false);

  const schemaSrc = require('node:fs').readFileSync(require('node:path').resolve(process.cwd(), 'src/models/shared/publication.schema.js'), 'utf-8');
  assert.ok(schemaSrc.includes("pre(['findOneAndUpdate', 'updateOne', 'updateMany']") && schemaSrc.includes("pre('insertMany'"));
});

test('Service, Category, and DeviceBrand lock slugs permanently after publication and Service blocks category moves', async () => {
  const orig = {
    catById: Category.findById, catOne: Category.findOne,
    svcById: Service.findById, svcOne: Service.findOne,
    brandById: DeviceBrand.findById, brandOne: DeviceBrand.findOne,
  };
  const catDoc = { _id: '507f1f77bcf86cd799439011', name: 'Laptop Repair', slug: 'laptop-repair', status: CONTENT_STATUS.PUBLISHED, slugLocked: false, save: async function () { return this; } };
  const svcDoc = { _id: '507f1f77bcf86cd799439012', title: 'Screen Fix', slug: 'screen-fix', category: '507f1f77bcf86cd799439011', status: CONTENT_STATUS.PUBLISHED, slugLocked: true, populate: async function () { return this; }, save: async function () { return this; } };
  const brandDoc = { _id: '507f1f77bcf86cd799439013', name: 'Dell', slug: 'dell', deviceTypes: ['LAPTOP'], publicStatus: CONTENT_STATUS.PUBLISHED, slugLocked: false, save: async function () { return this; } };

  Category.findById = async () => catDoc;
  Category.findOne = async () => null;
  Service.findById = async () => svcDoc;
  Service.findOne = async () => null;
  DeviceBrand.findById = async () => brandDoc;
  DeviceBrand.findOne = async () => null;

  try {
    await categoryService.update(catDoc._id, { name: 'Notebook & Laptop Repair' }, SUPER_ADMIN);
    assert.equal(catDoc.slug, 'laptop-repair');
    assert.equal(catDoc.slugLocked, true);

    await serviceService.updateStatus(svcDoc._id, CONTENT_STATUS.ARCHIVED, SUPER_ADMIN);
    await serviceService.update(svcDoc._id, { title: 'Updated Screen Fix Title' }, SUPER_ADMIN);
    assert.equal(svcDoc.slug, 'screen-fix');

    await assert.rejects(
      () => serviceService.update(svcDoc._id, { categoryId: '507f1f77bcf86cd799439099' }, SUPER_ADMIN),
      (err) => err.status === 409 && err.code === ERROR_CODES.CONFLICT && Boolean(err.fieldErrors?.category),
    );

    await deskConfigService.updateBrand(brandDoc._id, { name: 'Dell Inc.' }, SUPER_ADMIN);
    assert.equal(brandDoc.slug, 'dell');
    assert.equal(brandDoc.slugLocked, true);
  } finally {
    Category.findById = orig.catById;
    Category.findOne = orig.catOne;
    Service.findById = orig.svcById;
    Service.findOne = orig.svcOne;
    DeviceBrand.findById = orig.brandById;
    DeviceBrand.findOne = orig.brandOne;
  }
});

test('bulkUpdatePublicationStatus ratchets slugLocked and serviceAreas lock published location slugs', async () => {
  const doc = { _id: '507f1f77bcf86cd799439031', slug: 'macbook-repair', title: 'MacBook Repair', status: CONTENT_STATUS.DRAFT, slugLocked: false, save: async function () { return this; } };
  const fakeAudit = { create: async () => ({}) };
  await publicationService.bulkUpdatePublicationStatus({ Model: { findById: async () => doc }, entityType: PUBLICATION_ENTITY_TYPES.SERVICE, ids: [doc._id], status: CONTENT_STATUS.PUBLISHED, actor: SUPER_ADMIN, auditModel: fakeAudit });
  assert.equal(doc.slugLocked, true);

  await publicationService.bulkUpdatePublicationStatus({ Model: { findById: async () => doc }, entityType: PUBLICATION_ENTITY_TYPES.SERVICE, ids: [doc._id], status: CONTENT_STATUS.DRAFT, actor: SUPER_ADMIN, auditModel: fakeAudit });
  assert.equal(doc.slugLocked, true);

  const existingAreas = [{ name: 'Macherla', slug: 'macherla', status: CONTENT_STATUS.PUBLISHED, slugLocked: true, isPrimary: true }];
  const updatedAreas = settingService.normalizeServiceAreas([{ name: 'Macherla Town', slug: 'macherla', status: CONTENT_STATUS.DRAFT, isPrimary: true }], existingAreas);
  assert.equal(updatedAreas[0].slug, 'macherla');
  assert.equal(updatedAreas[0].slugLocked, true);

  assert.throws(() => settingService.normalizeServiceAreas([{ name: 'Macherla', slug: 'macherla-ap', status: CONTENT_STATUS.PUBLISHED }], existingAreas), { status: 409 });
  assert.throws(() => settingService.normalizeServiceAreas([{ name: 'Gurazala', status: CONTENT_STATUS.DRAFT }], existingAreas), { status: 409 });
});

test('errorHandler maps duplicate slug 11000 and MongoClientClosedError to 409 and 503', () => {
  const origConsoleError = console.error;
  console.error = () => {};
  const makeRes = () => {
    const res = { statusCode: 200, body: null };
    res.status = (c) => ((res.statusCode = c), res);
    res.json = (p) => ((res.body = p), res);
    return res;
  };
  try {
    const resDup = makeRes();
    errorHandler({ code: 11000, keyPattern: { slug: 1 } }, { originalUrl: '/api/admin/blog', requestId: 'r1' }, resDup, () => {});
    assert.equal(resDup.statusCode, 409);
    assert.equal(resDup.body.code, ERROR_CODES.CONFLICT);
    assert.match(resDup.body.fieldErrors.slug, /slug/i);

    const resClosed = makeRes();
    errorHandler({ name: 'MongoClientClosedError', message: 'Client was closed' }, { originalUrl: '/api/public/blog', requestId: 'r2' }, resClosed, () => {});
    assert.equal(resClosed.statusCode, 503);
    assert.equal(resClosed.body.code, ERROR_CODES.SERVICE_UNAVAILABLE);
    assert.equal(resClosed.body.retryable, true);
  } finally {
    console.error = origConsoleError;
  }
});
