import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Admin = require('../src/models/admin.model');
const PublicationAuditLog = require('../src/models/publicationAuditLog.model');
const QuoteImportRow = require('../src/models/quoteImportRow.model');
const QuoteImportBatch = require('../src/models/quoteImportBatch.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const { verifyProductionSecurityConfig } = require('../src/config/security');
const { redactMetadata, recordAuditEvent, listAuditLogs } = require('../src/services/audit.service');
const { confirmProductImport } = require('../src/services/quote/quoteImportCommit.service');
const { backfillAdminAppRoles } = require('../src/scripts/backfillAdminAppRoles');
const { APPS, APP_ROLES, AUDIT_ACTION_TYPES, CONTENT_STATUS, PUBLICATION_ENTITY_TYPES, ROLES } = require('../src/constants');

test('CSV update_existing import cannot overwrite PUBLISHED products as non-SUPER_ADMIN even when status is omitted', async () => {
  const origBatch = QuoteImportBatch.findById;
  const origRows = QuoteImportRow.find;
  const origProdFind = QuoteProduct.findById;

  const publishedProduct = {
    _id: '650000000000000000000301',
    name: 'Live Camera',
    slug: 'live-camera',
    status: CONTENT_STATUS.PUBLISHED,
    mrpPaise: 500000,
    offerPricePaise: 400000,
    save: async () => publishedProduct,
  };
  const rowDoc = {
    _id: '650000000000000000000302',
    rowNumber: 2,
    productId: publishedProduct._id,
    status: 'valid',
    rawData: { offerPricePaise: 100 },
    errors: [],
    save: async () => rowDoc,
  };
  const batchDoc = {
    _id: '650000000000000000000303',
    mode: 'update_existing',
    status: 'previewing',
    totalRows: 1,
    invalidRows: 0,
    appliedRows: 0,
    save: async () => batchDoc,
  };

  QuoteImportBatch.findById = async () => batchDoc;
  QuoteImportRow.find = () => ({ sort: async () => [rowDoc] });
  QuoteProduct.findById = () => ({ session: async () => publishedProduct });

  try {
    const res = await confirmProductImport(batchDoc._id, {
      _id: 'adm1',
      role: ROLES.ADMIN,
      appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_MANAGER }],
    });
    assert.equal(res.appliedRows, 0);
    assert.equal(res.skippedRows, 1);
    assert.equal(rowDoc.status, 'invalid');
    assert.match(rowDoc.errors[0].reason, /Published or archived content/i);
    assert.equal(publishedProduct.offerPricePaise, 400000);
  } finally {
    QuoteImportBatch.findById = origBatch;
    QuoteImportRow.find = origRows;
    QuoteProduct.findById = origProdFind;
  }
});

test('PublicationAuditLog accepts QUOTE_COMPATIBILITY_RULE and Admin schema accepts appRoles', () => {
  const auditDoc = new PublicationAuditLog({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_COMPATIBILITY_RULE,
    entityId: '650000000000000000000401',
    previousStatus: 'DRAFT',
    nextStatus: 'PUBLISHED',
  });
  assert.equal(auditDoc.validateSync(), undefined);

  const adminDoc = new Admin({
    email: 'desk.tech@servicedunia.com',
    password: 'StrongPassword12345',
    role: ROLES.ADMIN,
    appRoles: [{ app: APPS.DESK, role: APP_ROLES.DESK_TECHNICIAN }],
  });
  assert.equal(adminDoc.validateSync(), undefined);
});

test('audit service redacts secrets/PII, fails closed in strict mode, and production security verifies GUEST_COOKIE_SECRET', async () => {
  const sanitized = redactMetadata({
    password: 'plain-password',
    tokenHash: 'abc',
    email: 'customer@example.com',
    phone: '9876543210',
    note: 'Call 9876543210 or customer@example.com',
  });
  assert.equal(sanitized.password, '[REDACTED]');
  assert.equal(sanitized.tokenHash, '[REDACTED]');
  assert.equal(sanitized.email, 'cu***@example.com');
  assert.equal(sanitized.phone, '******3210');
  assert.equal(sanitized.note.includes('9876543210'), false);

  const failingAuditModel = { create: async () => { throw new Error('Audit store down'); } };
  await assert.rejects(
    () => recordAuditEvent({ action: AUDIT_ACTION_TYPES.USER_UPDATE, resourceType: 'Admin', summary: 'Role update' }, { strict: true, auditModel: failingAuditModel }),
    /Audit store down/,
  );
  const softRes = await recordAuditEvent(
    { action: AUDIT_ACTION_TYPES.AUTH_DENIED, resourceType: 'Endpoint', summary: 'Denied' },
    { strict: false, auditModel: failingAuditModel },
  );
  assert.equal(softRes, null);

  const prevJwtSecret = process.env.JWT_SECRET;
  const prevGuestSecret = process.env.GUEST_COOKIE_SECRET;
  delete process.env.JWT_SECRET;
  delete process.env.GUEST_COOKIE_SECRET;
  try {
    assert.throws(
      () => verifyProductionSecurityConfig({ NODE_ENV: 'production', JWT_SECRET: 'jwt-secret-only' }),
      /GUEST_COOKIE_SECRET must be configured/,
    );
    assert.throws(
      () => verifyProductionSecurityConfig({ NODE_ENV: 'production', JWT_SECRET: 'same', GUEST_COOKIE_SECRET: 'same' }),
      /must differ from JWT_SECRET/,
    );
    assert.doesNotThrow(
      () => verifyProductionSecurityConfig({ NODE_ENV: 'production', JWT_SECRET: 'jwt-s', GUEST_COOKIE_SECRET: 'guest-s' }),
    );
  } finally {
    if (prevJwtSecret !== undefined) process.env.JWT_SECRET = prevJwtSecret;
    else delete process.env.JWT_SECRET;
    if (prevGuestSecret !== undefined) process.env.GUEST_COOKIE_SECRET = prevGuestSecret;
    else delete process.env.GUEST_COOKIE_SECRET;
  }

  await assert.rejects(
    () => listAuditLogs({ app: 'invalid_app', outcome: 'BAD' }),
    (err) => err && err.status === 400 && err.code === 'VALIDATION_ERROR',
  );
});

test('backfillAdminAppRoles stays dry-run by default and preserves SUPER_ADMIN', async () => {
  const docs = [
    { _id: '1', email: 'owner@sd.test', role: ROLES.SUPER_ADMIN, appRoles: [], save: async () => {} },
    { _id: '2', email: 'tech@sd.test', role: ROLES.ADMIN, appRoles: [], save: async function () { this.saved = true; } },
    { _id: '3', email: 'unmapped@sd.test', role: ROLES.ADMIN, appRoles: [], save: async () => {} },
  ];
  const fakeAdmin = { find: () => ({ select: async () => docs }) };
  const map = { 'tech@sd.test': [{ app: APPS.DESK, role: APP_ROLES.DESK_TECHNICIAN }] };

  const dry = await backfillAdminAppRoles({ apply: false, assignmentMap: map, adminModel: fakeAdmin, auditFn: async () => {} });
  assert.equal(dry.mode, 'dry-run');
  assert.equal(dry.updated, 1);
  assert.deepEqual(dry.unassigned, ['unmapped@sd.test']);
  assert.equal(docs[1].appRoles.length, 0);

  const applied = await backfillAdminAppRoles({ apply: true, confirmApply: true, assignmentMap: map, adminModel: fakeAdmin, auditFn: async () => {} });
  assert.equal(applied.mode, 'apply');
  assert.equal(docs[1].saved, true);
  assert.equal(docs[1].appRoles[0].role, APP_ROLES.DESK_TECHNICIAN);
});
