import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Blog = require('../src/models/blog.model.js');
const Category = require('../src/models/category.model.js');
const Service = require('../src/models/service.model.js');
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

    assert.deepEqual(filters[0].status, { $nin: ['DRAFT', 'ARCHIVED'] });
    assert.equal(filters[0].isPublished, true);

    assert.deepEqual(filters[1].status, { $ne: 'DRAFT' });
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
      isPublished: true,
      status: { $ne: 'DRAFT' },
    });
  } finally {
    Blog.findOne = originalFindOne;
  }
});

test('categoryService.list and serviceService.listPublic exclude archived entries from default active listings', async () => {
  const origCatFind = Category.find;
  const origSvcFind = Service.find;
  let catFilter = null;
  let svcFilter = null;

  Category.find = (f) => {
    catFilter = f;
    return { sort: async () => [] };
  };
  Service.find = (f) => {
    svcFilter = f;
    return {
      populate: () => ({
        select: async () => [],
      }),
    };
  };

  try {
    await categoryService.list(false);
    await serviceService.listPublic({});
    assert.deepEqual(catFilter, { isActive: true, isArchived: { $ne: true } });
    assert.deepEqual(svcFilter, { isActive: true, isDeleted: false, isArchived: { $ne: true } });
  } finally {
    Category.find = origCatFind;
    Service.find = origSvcFind;
  }
});
