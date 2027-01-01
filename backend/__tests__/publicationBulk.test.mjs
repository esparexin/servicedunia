import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fs = require('node:fs');
const path = require('node:path');
const publicationService = require('../src/services/publication.service');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES, ROLES } = require('../src/constants');

test('bulkUpdatePublicationStatus enforces SUPER_ADMIN RBAC and records audit logs with accurate counts', async () => {
  const docs = new Map([
    ['507f1f77bcf86cd799439011', { _id: '507f1f77bcf86cd799439011', slug: 'svc-1', title: 'Service 1', status: CONTENT_STATUS.DRAFT, save: async function save() { return this; } }],
    ['507f1f77bcf86cd799439012', { _id: '507f1f77bcf86cd799439012', slug: 'svc-2', title: 'Service 2', status: CONTENT_STATUS.PUBLISHED, save: async function save() { return this; } }],
  ]);
  const auditRows = [];
  const FakeModel = { findById: async (id) => docs.get(id) || null };
  const FakeAudit = { create: async (row) => (auditRows.push(row), row) };

  await assert.rejects(
    () =>
      publicationService.bulkUpdatePublicationStatus({
        Model: FakeModel,
        entityType: PUBLICATION_ENTITY_TYPES.SERVICE,
        ids: ['507f1f77bcf86cd799439011'],
        status: CONTENT_STATUS.PUBLISHED,
        actor: { _id: 'a1', role: ROLES.ADMIN },
        auditModel: FakeAudit,
      }),
    { status: 403 },
  );

  const result = await publicationService.bulkUpdatePublicationStatus({
    Model: FakeModel,
    entityType: PUBLICATION_ENTITY_TYPES.SERVICE,
    ids: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', '507f1f77bcf86cd799439099'],
    status: CONTENT_STATUS.PUBLISHED,
    actor: { _id: 'sa1', email: 'owner@servicedunia.com', role: ROLES.SUPER_ADMIN },
    auditModel: FakeAudit,
  });

  assert.equal(result.status, CONTENT_STATUS.PUBLISHED);
  assert.equal(result.updatedCount, 1);
  assert.equal(result.unchangedCount, 1);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0].id, '507f1f77bcf86cd799439099');
  assert.equal(auditRows.length, 1);
  assert.equal(auditRows[0].mode, 'BULK');
  assert.equal(auditRows[0].previousStatus, CONTENT_STATUS.DRAFT);
  assert.equal(auditRows[0].nextStatus, CONTENT_STATUS.PUBLISHED);
});

test('admin.routes protects bulk-status and publication-audit routes with SUPER_ADMIN RBAC', () => {
  const routesSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/routes/admin.routes.js'), 'utf-8');
  for (const fragment of [
    "router.patch('/blog/bulk-status', authorize(ROLES.SUPER_ADMIN)",
    "router.patch('/categories/bulk-status', authorize(ROLES.SUPER_ADMIN)",
    "router.patch('/services/bulk-status', authorize(ROLES.SUPER_ADMIN)",
    "router.patch('/brands/bulk-status', authorize(ROLES.SUPER_ADMIN)",
    "router.get('/publication-audit', authorize(ROLES.SUPER_ADMIN)",
  ]) {
    assert.ok(routesSrc.includes(fragment), `Missing SUPER_ADMIN guard on ${fragment}`);
  }
});

test('publication guard blocks publishing draft-labeled or placeholder case studies across single and bulk workflows', async () => {
  const Blog = require('../src/models/blog.model');
  const blogService = require('../src/services/blog.service');
  const { assertPublishableContent } = require('../src/services/publication.guard');
  const superAdmin = { _id: 'sa1', email: 'owner@servicedunia.com', role: ROLES.SUPER_ADMIN };

  const draftCase = {
    _id: '507f1f77bcf86cd799439021',
    slug: 'case-study-pending',
    title: 'Case Study (Draft — Pending Bench Evidence): Hinge Repair',
    excerpt: 'DRAFT CASE STUDY SHELL: Add verified photos first.',
    content: '[Add verified mount boss condition]',
    status: CONTENT_STATUS.DRAFT,
    save: async function save() { return this; },
  };
  const verifiedGuide = {
    _id: '507f1f77bcf86cd799439022',
    slug: 'verified-guide',
    title: 'Verified Laptop Hinge Guide',
    content: 'Hold top centre of lid.',
    status: CONTENT_STATUS.DRAFT,
    save: async function save() { return this; },
  };

  assert.throws(() => assertPublishableContent(draftCase, CONTENT_STATUS.PUBLISHED), { status: 400 });
  assert.doesNotThrow(() => assertPublishableContent(draftCase, CONTENT_STATUS.DRAFT));
  assert.doesNotThrow(() => assertPublishableContent(verifiedGuide, CONTENT_STATUS.PUBLISHED));

  const origFindById = Blog.findById;
  Blog.findById = async (id) => (id === draftCase._id ? draftCase : null);
  try {
    await assert.rejects(() => blogService.updateBlogStatus(draftCase._id, CONTENT_STATUS.PUBLISHED, superAdmin), { status: 400 });
    assert.equal(draftCase.status, CONTENT_STATUS.DRAFT);
  } finally {
    Blog.findById = origFindById;
  }

  const bulkDocs = new Map([[draftCase._id, draftCase], [verifiedGuide._id, verifiedGuide]]);
  const res = await publicationService.bulkUpdatePublicationStatus({
    Model: { findById: async (id) => bulkDocs.get(id) || null },
    entityType: PUBLICATION_ENTITY_TYPES.BLOG,
    ids: [draftCase._id, verifiedGuide._id],
    status: CONTENT_STATUS.PUBLISHED,
    actor: superAdmin,
    auditModel: { create: async (r) => r },
  });
  assert.equal(res.updatedCount, 1);
  assert.equal(res.failed.length, 1);
  assert.equal(res.failed[0].id, draftCase._id);
  assert.equal(draftCase.status, CONTENT_STATUS.DRAFT);
  assert.equal(verifiedGuide.status, CONTENT_STATUS.PUBLISHED);
});
