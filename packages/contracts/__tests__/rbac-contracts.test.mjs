import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esmContracts from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjsContracts = require('../dist/cjs/index.js');

const {
  ADMIN_WORKSPACE_PERMISSIONS,
  ALL_PERMISSIONS,
  APPS,
  APP_DISPLAY_NAMES,
  APP_ROLES,
  APP_ROLE_DEFINITIONS,
  AUDIT_ACTION_METADATA,
  AUDIT_ACTION_TYPES,
  AUDIT_OUTCOMES,
  AUDIT_OUTCOME_LABELS,
  PERMISSIONS,
  PERMISSION_METADATA,
  PUBLICATION_ENTITY_TYPES,
  ROLES,
  STAFF_NAVIGATION_CONFIG,
  appRoleAssignmentSchema,
  auditLogDtoSchema,
  createAdminSchema,
  getAuditActionLabel,
  getAuthorizedAppSections,
  getPermissionMetadata,
  hasAnyPermission,
  hasPermission,
  resolveDefaultStaffLandingPath,
  resolveEffectivePermissions,
} = esmContracts;

test('CJS and ESM builds expose identical RBAC constants, staff nav config, and QUOTE_COMPATIBILITY_RULE enum', () => {
  assert.deepEqual(cjsContracts.APPS, APPS);
  assert.deepEqual(cjsContracts.APP_ROLES, APP_ROLES);
  assert.deepEqual(cjsContracts.PERMISSIONS, PERMISSIONS);
  assert.deepEqual(cjsContracts.AUDIT_ACTION_TYPES, AUDIT_ACTION_TYPES);
  assert.deepEqual(cjsContracts.AUDIT_OUTCOMES, AUDIT_OUTCOMES);
  assert.equal(PUBLICATION_ENTITY_TYPES.QUOTE_COMPATIBILITY_RULE, 'QUOTE_COMPATIBILITY_RULE');
  assert.equal(cjsContracts.PUBLICATION_ENTITY_TYPES.QUOTE_COMPATIBILITY_RULE, 'QUOTE_COMPATIBILITY_RULE');
  assert.equal(cjsContracts.STAFF_NAVIGATION_CONFIG.length, STAFF_NAVIGATION_CONFIG.length);
});

test('deny-by-default: legacy ADMIN with empty appRoles receives zero permissions and zero nav apps', () => {
  const bareAdmin = { role: ROLES.ADMIN, isActive: true, appRoles: [] };
  assert.deepEqual(resolveEffectivePermissions(bareAdmin), []);
  assert.equal(hasPermission(bareAdmin, PERMISSIONS.CMS_SERVICES_READ), false);
  assert.equal(hasPermission(bareAdmin, PERMISSIONS.DESK_JOBSHEETS_READ), false);
  assert.equal(hasPermission(bareAdmin, PERMISSIONS.QUOTE_PRODUCTS_READ), false);
  assert.deepEqual(getAuthorizedAppSections(bareAdmin), []);
  assert.equal(resolveDefaultStaffLandingPath(bareAdmin), null);

  const inactiveSa = { role: ROLES.SUPER_ADMIN, isActive: false, appRoles: [] };
  assert.deepEqual(resolveEffectivePermissions(inactiveSa), []);
  assert.deepEqual(getAuthorizedAppSections(inactiveSa), []);
});

test('shared.brands.read never exposes Administration workspace and Quote pricing read/write stay separated', () => {
  assert.equal(ADMIN_WORKSPACE_PERMISSIONS.includes(PERMISSIONS.SHARED_BRANDS_READ), false);

  const cmsUser = { role: ROLES.ADMIN, isActive: true, appRoles: [{ app: APPS.SERVICEDUNIA, role: APP_ROLES.CMS_EDITOR }] };
  assert.equal(hasPermission(cmsUser, PERMISSIONS.SHARED_BRANDS_READ), true);
  assert.equal(hasAnyPermission(cmsUser, ADMIN_WORKSPACE_PERMISSIONS), false);
  assert.deepEqual(getAuthorizedAppSections(cmsUser).map((a) => a.id), [APPS.SERVICEDUNIA]);

  const quoteEditor = { role: ROLES.ADMIN, isActive: true, appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_EDITOR }] };
  assert.equal(hasPermission(quoteEditor, PERMISSIONS.QUOTE_PRODUCTS_WRITE), true);
  assert.equal(hasPermission(quoteEditor, PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ), false);
  assert.equal(hasPermission(quoteEditor, PERMISSIONS.QUOTE_PRODUCTS_PRICING_WRITE), false);

  const quoteOp = { role: ROLES.ADMIN, isActive: true, appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_OPERATOR }] };
  assert.equal(hasPermission(quoteOp, PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ), true);
  assert.equal(hasPermission(quoteOp, PERMISSIONS.QUOTE_PRODUCTS_PRICING_WRITE), false);
  assert.equal(hasPermission(quoteOp, PERMISSIONS.QUOTE_QUOTATIONS_PRICE), true);

  const quoteMgr = { role: ROLES.ADMIN, isActive: true, appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_MANAGER }] };
  assert.equal(hasPermission(quoteMgr, PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ), true);
  assert.equal(hasPermission(quoteMgr, PERMISSIONS.QUOTE_PRODUCTS_PRICING_WRITE), true);
  assert.equal(hasPermission(quoteMgr, PERMISSIONS.QUOTE_MASTER_DATA_MANAGE), false);
  assert.equal(hasPermission(quoteMgr, PERMISSIONS.QUOTE_IMPORTS_EXECUTE), false);
});

test('multi-app role assignments combine cleanly and reject mismatched app/role pairs', () => {
  const multiUser = {
    role: ROLES.ADMIN,
    isActive: true,
    appRoles: [
      { app: APPS.SERVICEDUNIA, role: APP_ROLES.CMS_MANAGER },
      { app: APPS.DESK, role: APP_ROLES.DESK_TECHNICIAN },
    ],
  };
  assert.deepEqual(
    getAuthorizedAppSections(multiUser).map((a) => a.id),
    [APPS.SERVICEDUNIA, APPS.DESK],
  );
  assert.equal(hasPermission(multiUser, PERMISSIONS.CMS_INQUIRIES_DELETE), false);
  assert.equal(hasPermission(multiUser, PERMISSIONS.DESK_BILLING_REVERSE), false);

  assert.equal(appRoleAssignmentSchema.safeParse({ app: APPS.DESK, role: APP_ROLES.CMS_EDITOR }).success, false);
  assert.equal(
    createAdminSchema.safeParse({
      email: 'ops@servicedunia.com',
      password: 'VeryStrongStaffPassword123',
      role: ROLES.ADMIN,
      appRoles: [
        { app: APPS.DESK, role: APP_ROLES.DESK_OPERATOR },
        { app: APPS.DESK, role: APP_ROLES.DESK_OPERATOR },
      ],
    }).success,
    false,
  );
  assert.ok(APP_ROLE_DEFINITIONS[APP_ROLES.QUOTE_OPERATOR].label === 'Quote Operator');
  assert.ok(auditLogDtoSchema.safeParse({
    id: 'a1',
    actorId: 'u1',
    actorEmail: 'owner@servicedunia.com',
    app: APPS.ADMIN,
    action: AUDIT_ACTION_TYPES.USER_UPDATE,
    resourceType: 'Admin',
    resourceId: 'u2',
    summary: 'Updated roles',
    outcome: AUDIT_OUTCOMES.SUCCESS,
    createdAt: new Date().toISOString(),
  }).success);
});

test('every permission and audit action has valid centralized display metadata in SSOT', () => {
  assert.deepEqual(cjsContracts.PERMISSION_METADATA, PERMISSION_METADATA);
  assert.deepEqual(cjsContracts.AUDIT_ACTION_METADATA, AUDIT_ACTION_METADATA);
  for (const perm of ALL_PERMISSIONS) {
    const meta = getPermissionMetadata(perm);
    assert.ok(meta.label.trim().length > 2, `Missing label for ${perm}`);
    assert.ok(meta.description.trim().length > 5, `Missing description for ${perm}`);
    assert.ok(meta.group.trim().length > 2, `Missing group for ${perm}`);
    assert.ok(['read', 'draft_write', 'write', 'restricted'].includes(meta.accessLevel), `Invalid accessLevel for ${perm}`);
  }
  for (const action of Object.values(AUDIT_ACTION_TYPES)) {
    assert.ok(AUDIT_ACTION_METADATA[action]?.label, `Missing audit action label for ${action}`);
    assert.ok(getAuditActionLabel(action).length > 2);
  }
  for (const app of Object.values(APPS)) {
    assert.ok(APP_DISPLAY_NAMES[app]);
  }
  for (const outcome of Object.values(AUDIT_OUTCOMES)) {
    assert.ok(AUDIT_OUTCOME_LABELS[outcome]);
  }
});
