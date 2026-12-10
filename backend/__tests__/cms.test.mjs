import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const About = require('../src/models/about.model.js');
const Blog = require('../src/models/blog.model.js');
const Category = require('../src/models/category.model.js');
const Service = require('../src/models/service.model.js');
const aboutService = require('../src/services/about.service.js');
const blogService = require('../src/services/blog.service.js');
const categoryService = require('../src/services/category.service.js');
const serviceService = require('../src/services/service.service.js');

test('blogService.getAllBlogs excludes drafts and archived items by default, enables searchable archive on query', async () => {
  const originalFind = Blog.find;
  const filters = [];

  Blog.find = (filter) => {
    filters.push(filter);
    return { sort: async () => [] };
  };

  try {
    await blogService.getAllBlogs({});
    await blogService.getAllBlogs({ q: 'motherboard', contentType: 'troubleshooting', tag: 'ssd' });

    assert.equal(filters[0].status, 'PUBLISHED');
    assert.deepEqual(filters[1].status, { $in: ['PUBLISHED', 'ARCHIVED'] });
    assert.equal(filters[1].contentType, 'troubleshooting');
    assert.ok(filters[1].tags instanceof RegExp);
    assert.ok(Array.isArray(filters[1].$or));
  } finally {
    Blog.find = originalFind;
  }
});

test('blogService.getBySlug strictly blocks DRAFT content while permitting archived content', async () => {
  const originalFindOne = Blog.findOne;
  let capturedQuery = null;

  Blog.findOne = async (query) => {
    capturedQuery = query;
    return null;
  };

  try {
    await assert.rejects(() => blogService.getBySlug('draft-post'), { status: 404 });
    assert.deepEqual(capturedQuery, {
      slug: 'draft-post',
      status: { $in: ['PUBLISHED', 'ARCHIVED'] },
    });
  } finally {
    Blog.findOne = originalFindOne;
  }
});

test('categoryService.list and serviceService.listPublic enforce parent category and PUBLISHED visibility', async () => {
  const origCatFind = Category.find;
  const origSvcFind = Service.find;
  const catFilters = [];
  let svcFilter = null;

  Category.find = (f) => {
    catFilters.push(f);
    if (catFilters.length === 1) return { sort: async () => [] };
    return { select: async () => [{ _id: '507f1f77bcf86cd799439011' }] };
  };
  Service.find = (f) => {
    svcFilter = f;
    return { populate: () => ({ select: async () => [] }) };
  };

  try {
    await categoryService.list(false);
    await serviceService.listPublic({});
    assert.deepEqual(catFilters[0], { status: 'PUBLISHED' });
    assert.deepEqual(svcFilter, {
      status: { $in: ['PUBLISHED'] },
      isDeleted: false,
      category: { $in: ['507f1f77bcf86cd799439011'] },
    });
  } finally {
    Category.find = origCatFind;
    Service.find = origSvcFind;
  }
});

test('serviceService hides services whose parent category is DRAFT on direct slug and list lookups', async () => {
  const origCatFind = Category.find;
  const origSvcFindOne = Service.findOne;

  Category.find = () => ({ select: async () => [] });
  Service.findOne = () => ({
    populate: async () => ({ _id: 'svc1', slug: 'dc-jack', status: 'PUBLISHED', category: { _id: 'cat1', slug: 'laptops', status: 'DRAFT' } }),
  });

  try {
    const emptyList = await serviceService.listPublic({});
    assert.deepEqual(emptyList, []);
    await assert.rejects(() => serviceService.get('dc-jack'), { status: 404 });
  } finally {
    Category.find = origCatFind;
    Service.findOne = origSvcFindOne;
  }
});

test('CMS defaults to DRAFT, blocks ADMIN publication/live-edit escalation with 403, and permits SUPER_ADMIN transitions', async () => {
  const origCatFindOne = Category.findOne;
  const origCatFindById = Category.findById;
  const origCatCreate = Category.create;
  const origSvcFindOne = Service.findOne;
  const origSvcFindById = Service.findById;
  const origSvcCreate = Service.create;
  const origBlogCreate = Blog.create;
  const origBlogFindById = Blog.findById;
  const origAboutFindOne = About.findOne;
  const origAboutCreate = About.create;

  let createdCat = null;
  let createdSvc = null;
  let createdBlog = null;
  let createdAbout = null;

  Category.findOne = async () => null;
  Category.create = async (p) => { createdCat = p; return { _id: 'c1', ...p }; };
  Service.findOne = async () => null;
  Service.create = async (p) => { createdSvc = p; return { _id: 's1', ...p }; };
  Blog.create = async (p) => { createdBlog = p; return { _id: 'b1', ...p }; };
  About.findOne = async () => null;
  About.create = async (p) => { createdAbout = p; return { _id: 'a1', ...p }; };

  const regularAdmin = { _id: 'adm1', role: 'ADMIN' };
  const superAdmin = { _id: 'sa1', role: 'SUPER_ADMIN' };

  try {
    // Draft by default for ADMIN
    await categoryService.create({ name: 'MacBook Repair' }, regularAdmin);
    await serviceService.create({ title: 'Logic Board Fix', categoryId: 'c1' }, 'adm1', regularAdmin);
    await blogService.createBlog({ title: 'Heat Tips', content: 'Clean vents.' }, regularAdmin);
    await aboutService.getAbout();

    assert.equal(createdCat.status, 'DRAFT');
    assert.equal(createdSvc.status, 'DRAFT');
    assert.equal(createdBlog.status, 'DRAFT');
    assert.equal(createdAbout.status, 'DRAFT');

    // Reject ADMIN publish via create payload (new or legacy booleans)
    await assert.rejects(() => categoryService.create({ name: 'Sneaky', status: 'PUBLISHED' }, regularAdmin), { status: 403 });
    await assert.rejects(() => serviceService.create({ title: 'Sneaky', categoryId: 'c1', isActive: true }, 'adm1', regularAdmin), { status: 403 });
    await assert.rejects(() => blogService.createBlog({ title: 'Sneaky', content: 'x', isPublished: true }, regularAdmin), { status: 403 });

    // Reject ADMIN modifying or unpublishing already PUBLISHED records
    const liveCat = { _id: 'c1', status: 'PUBLISHED', save: async () => liveCat };
    const liveSvc = { _id: 's1', status: 'PUBLISHED', populate: async () => liveSvc, save: async () => liveSvc };
    const liveBlog = { _id: 'b1', status: 'PUBLISHED', save: async () => liveBlog };
    Category.findById = async () => liveCat;
    Service.findById = async () => liveSvc;
    Blog.findById = async () => liveBlog;

    await assert.rejects(() => categoryService.update('c1', { name: 'Edited Live' }, regularAdmin), { status: 403 });
    await assert.rejects(() => serviceService.update('s1', { price: 'Free' }, regularAdmin), { status: 403 });
    await assert.rejects(() => blogService.updateBlog('b1', { title: 'Edited Live' }, regularAdmin), { status: 403 });
    await assert.rejects(() => serviceService.updateStatus('s1', 'DRAFT', regularAdmin), { status: 403 });
    await assert.rejects(() => categoryService.updateStatus('c1', 'PUBLISHED', regularAdmin), { status: 403 });

    // SUPER_ADMIN can transition status and update live entries
    await categoryService.updateStatus('c1', 'ARCHIVED', superAdmin);
    assert.equal(liveCat.status, 'ARCHIVED');
    await serviceService.updateStatus('s1', 'DRAFT', superAdmin);
    assert.equal(liveSvc.status, 'DRAFT');
    await blogService.updateBlogStatus('b1', 'ARCHIVED', superAdmin);
    assert.equal(liveBlog.status, 'ARCHIVED');

    // Regular ADMIN CAN edit DRAFT content cleanly
    await serviceService.update('s1', { title: 'Updated Draft Logic Board Fix' }, regularAdmin);
    assert.equal(liveSvc.status, 'DRAFT');
  } finally {
    Category.findOne = origCatFindOne;
    Category.findById = origCatFindById;
    Category.create = origCatCreate;
    Service.findOne = origSvcFindOne;
    Service.findById = origSvcFindById;
    Service.create = origSvcCreate;
    Blog.create = origBlogCreate;
    Blog.findById = origBlogFindById;
    About.findOne = origAboutFindOne;
    About.create = origAboutCreate;
  }
});
