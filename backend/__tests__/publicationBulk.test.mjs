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
