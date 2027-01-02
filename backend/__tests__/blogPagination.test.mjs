import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Blog = require('../src/models/blog.model.js');
const DeviceModel = require('../src/models/deviceModel.model.js');
const blogService = require('../src/services/blog.service.js');
const { KNOWLEDGE_TOPICS, OS_PLATFORMS } = require('../src/constants/index.js');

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

test('blogService.getBySlug excludes DRAFT/hidden-brand models from public relatedModelIds', async () => {
  const origBlogFindOne = Blog.findOne;
  const origModelFind = DeviceModel.find;

  Blog.findOne = async () => ({
    _id: 'b1',
    slug: 'macbook-guide',
    status: 'PUBLISHED',
    relatedModelIds: ['m-live', 'm-draft-brand'],
  });
  DeviceModel.find = () => ({
    populate: () => ({
      select: async () => [
        { _id: 'm-live', brand: { publicStatus: 'PUBLISHED' } },
        { _id: 'm-draft-brand', brand: { publicStatus: 'DRAFT' } },
      ],
    }),
  });

  try {
    const blog = await blogService.getBySlug('macbook-guide');
    assert.deepEqual(blog.relatedModelIds, ['m-live']);
  } finally {
    Blog.findOne = origBlogFindOne;
    DeviceModel.find = origModelFind;
  }
});
