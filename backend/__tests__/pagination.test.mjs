import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PAGINATION_DEFAULTS } = require('../src/constants');
const { parsePagination, paginateModel } = require('../src/utils/pagination');
const serviceService = require('../src/services/service.service');
const Service = require('../src/models/service.model');

test('parsePagination enforces default limit 20, max limit 100, sort whitelist, and stable _id tie-breaker', () => {
  const defaults = parsePagination({}, { allowedSortFields: ['createdAt', 'title'] });
  assert.equal(defaults.page, 1);
  assert.equal(defaults.limit, PAGINATION_DEFAULTS.DEFAULT_LIMIT);
  assert.equal(defaults.limit, 20);
  assert.equal(defaults.skip, 0);
  assert.deepEqual(defaults.sort, { createdAt: -1, _id: -1 });

  const custom = parsePagination(
    { page: '3', limit: '50', sortBy: 'title', sortOrder: 'asc', q: '  dell  ' },
    { allowedSortFields: ['createdAt', 'title'] },
  );
  assert.equal(custom.page, 3);
  assert.equal(custom.limit, 50);
  assert.equal(custom.skip, 100);
  assert.deepEqual(custom.sort, { title: 1, _id: 1 });
  assert.equal(custom.searchQuery, 'dell');

  const clamped = parsePagination(
    { page: '-5', limit: '999', sortBy: '$where', sortOrder: 'invalid' },
    { allowedSortFields: ['createdAt'] },
  );
  assert.equal(clamped.page, 1);
  assert.equal(clamped.limit, 100);
  assert.deepEqual(clamped.sort, { createdAt: -1, _id: -1 });
});

test('paginateModel executes skip/limit/sort and countDocuments and returns PaginatedList metadata', async () => {
  let capturedSort = null;
  let capturedSkip = null;
  let capturedLimit = null;

  const FakeModel = {
    find: () => ({
      sort: (s) => {
        capturedSort = s;
        return {
          skip: (n) => {
            capturedSkip = n;
            return {
              limit: async (l) => {
                capturedLimit = l;
                return [{ _id: '1' }, { _id: '2' }];
              },
            };
          },
        };
      },
    }),
    countDocuments: async () => 45,
  };

  const result = await paginateModel(FakeModel, {
    filter: { status: 'PUBLISHED' },
    query: { page: '2', limit: '20' },
    allowedSortFields: ['createdAt'],
  });

  assert.deepEqual(capturedSort, { createdAt: -1, _id: -1 });
  assert.equal(capturedSkip, 20);
  assert.equal(capturedLimit, 20);
  assert.equal(result.items.length, 2);
  assert.deepEqual(result.pagination, { page: 2, limit: 20, total: 45, pages: 3 });
});

test('serviceService.listAdmin applies server-side search, status filter, and pagination', async () => {
  const origFind = Service.find;
  const origCount = Service.countDocuments;
  let capturedFilter = null;

  Service.find = (filter) => {
    capturedFilter = filter;
    return {
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: async () => [],
          }),
        }),
      }),
    };
  };
  Service.countDocuments = async () => 0;

  try {
    const res = await serviceService.listAdmin({ page: '2', limit: '50', status: 'DRAFT', q: 'battery' });
    assert.equal(capturedFilter.isDeleted, false);
    assert.equal(capturedFilter.status, 'DRAFT');
    assert.ok(Array.isArray(capturedFilter.$or));
    assert.deepEqual(res.pagination, { page: 2, limit: 50, total: 0, pages: 1 });
  } finally {
    Service.find = origFind;
    Service.countDocuments = origCount;
  }
});
