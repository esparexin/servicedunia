import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  APP_ROLES,
  APPS,
  getAuthorizedAppSections,
  hasPermission,
  PERMISSIONS,
  resolveDefaultStaffLandingPath,
  resolveStaffActiveApp,
  ROLES,
  STAFF_NAVIGATION_CONFIG,
} from '@servicedunia/contracts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const readFrontend = (relPath) => fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');

test('Multi-application SSOT navigation & Administration routes exist cleanly', () => {
  const expectedRoutes = [
    '/admin/dashboard', '/admin/services', '/admin/categories', '/admin/blogs', '/admin/about', '/admin/inquiries',
    '/desk/job-sheets', '/desk/customers', '/desk/config',
    '/admin/quotations', '/admin/quote-products', '/admin/quote-categories', '/admin/quote-master-data', '/admin/quote-rules', '/admin/quote-imports',
    '/admin/users', '/admin/roles', '/admin/audit-logs', '/admin/brands', '/admin/settings',
  ];
  const configured = new Set(STAFF_NAVIGATION_CONFIG.flatMap((s) => s.items.map((i) => i.href.split('?')[0])));
  for (const route of expectedRoutes) {
    assert.ok(configured.has(route), `Missing route in STAFF_NAVIGATION_CONFIG: ${route}`);
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app', route.slice(1), 'page.tsx')), `Missing page.tsx for ${route}`);
  }
  assert.equal(resolveStaffActiveApp('/admin/users'), APPS.ADMIN);
  assert.equal(resolveStaffActiveApp('/admin/roles'), APPS.ADMIN);
  assert.equal(resolveStaffActiveApp('/admin/audit-logs'), APPS.ADMIN);
  assert.equal(resolveStaffActiveApp('/admin/brands'), APPS.ADMIN);
  assert.equal(resolveStaffActiveApp('/admin/settings'), APPS.ADMIN);
  assert.equal(resolveStaffActiveApp('/desk/job-sheets'), APPS.DESK);
  assert.equal(resolveStaffActiveApp('/admin/quote-products'), APPS.QUOTE);
  assert.equal(resolveStaffActiveApp('/admin/dashboard'), APPS.SERVICEDUNIA);
});

test('Application visibility enforces deny-by-default and shared.brands.read never exposes Administration', () => {
  const legacyEmptyAdmin = { role: ROLES.ADMIN, appRoles: [] };
  assert.deepEqual(getAuthorizedAppSections(legacyEmptyAdmin), []);
  assert.equal(resolveDefaultStaffLandingPath(legacyEmptyAdmin), null);

  const quoteEditor = { role: ROLES.ADMIN, appRoles: [{ app: APPS.QUOTE, role: APP_ROLES.QUOTE_EDITOR }] };
  assert.equal(hasPermission(quoteEditor, PERMISSIONS.SHARED_BRANDS_READ), true);
  assert.equal(hasPermission(quoteEditor, PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ), false);
  const quoteEditorApps = getAuthorizedAppSections(quoteEditor).map((a) => a.id);
  assert.deepEqual(quoteEditorApps, [APPS.QUOTE]);
  assert.ok(!quoteEditorApps.includes(APPS.ADMIN), 'shared.brands.read must never expose Administration workspace');

  const multiAppStaff = {
    role: ROLES.ADMIN,
    appRoles: [
      { app: APPS.SERVICEDUNIA, role: APP_ROLES.CMS_EDITOR },
      { app: APPS.DESK, role: APP_ROLES.DESK_OPERATOR },
    ],
  };
  const multiApps = getAuthorizedAppSections(multiAppStaff).map((a) => a.id);
  assert.deepEqual(multiApps, [APPS.SERVICEDUNIA, APPS.DESK]);
  assert.equal(resolveDefaultStaffLandingPath(multiAppStaff), '/admin/dashboard');

  const superAdmin = { role: ROLES.SUPER_ADMIN, appRoles: [] };
  assert.deepEqual(getAuthorizedAppSections(superAdmin).map((a) => a.id), [APPS.SERVICEDUNIA, APPS.DESK, APPS.QUOTE, APPS.ADMIN]);
});

test('AppSwitcher, shells, PermissionGate, Administration panels, and bookmark redirects are wired accessibly', () => {
  const switcher = readFrontend('components/admin/AppSwitcher.tsx');
  const adminShell = readFrontend('components/admin/AdminShell.tsx');
  const deskShell = readFrontend('components/desk/DeskShell.tsx');
  const authHook = readFrontend('hooks/useAdminAuth.ts');
  const gate = readFrontend('components/auth/PermissionGate.tsx');

  assert.ok(switcher.includes('aria-haspopup') && switcher.includes('role="menu"') && switcher.includes('role="menuitem"'));
  assert.ok(adminShell.includes('min-w-[44px] min-h-[44px]') && adminShell.includes('aria-current={active'));
  assert.ok(deskShell.includes('min-w-[44px] min-h-[44px]') && deskShell.includes('AppSwitcher'));
  assert.ok(authHook.includes('adminGetProfile') && authHook.includes('hasPermission') && authHook.includes('hasAnyPermission'));
  assert.ok(gate.includes('StateBanner') && gate.includes('canAny'));

  const usersPanel = readFrontend('components/admin/AdminUserManagerPanel.tsx');
  const appRolesField = readFrontend('components/admin/UserAppRolesField.tsx');
  const rolesPanel = readFrontend('components/admin/RolesPermissionsPanel.tsx');
  const roleCard = readFrontend('components/admin/RolePermissionCard.tsx');
  const auditPanel = readFrontend('components/admin/AuditLogsPanel.tsx');
  const pubTab = readFrontend('components/admin/PublicationHistoryTab.tsx');
  const brandsPanel = readFrontend('components/admin/AdminBrandsPanel.tsx');
  const settings = readFrontend('components/admin/AdminSettingsWorkspace.tsx');
  const nextConfig = readFrontend('next.config.ts');
  const tsconfig = readFrontend('tsconfig.json');
  const eslintConfig = readFrontend('eslint.config.mjs');

  assert.ok(usersPanel.includes('UserAppRolesField') && usersPanel.includes('PERMISSIONS.ADMIN_USERS_READ'));
  assert.ok(appRolesField.includes('APP_ROLE_DEFINITIONS') && appRolesField.includes('Deny-by-Default'));
  assert.ok(rolesPanel.includes('adminGetRolesMatrix') && rolesPanel.includes('RolePermissionCard') && rolesPanel.includes('Show technical keys'));
  assert.ok(roleCard.includes('getPermissionMetadata') && roleCard.includes('Restricted in this role'));
  assert.ok(auditPanel.includes('adminGetAuditLogs') && auditPanel.includes('PublicationHistoryTab') && auditPanel.includes('getAuditActionLabel'));
  assert.ok(pubTab.includes('adminGetPublicationAudit'));
  assert.ok(brandsPanel.includes('Brand Management'));
  assert.ok(STAFF_NAVIGATION_CONFIG.some((s) => s.items.some((i) => i.label === 'Brand Management')));
  assert.ok(settings.includes("about: '/admin/about'") && settings.includes("users: '/admin/users'"));
  assert.ok(nextConfig.includes('PHASE_DEVELOPMENT_SERVER') && nextConfig.includes("'.next-dev'"), 'next.config.ts must isolate dev build directory');
  assert.ok(tsconfig.includes('.next-dev/types/**/*.ts') && eslintConfig.includes('.next-dev/**'));
  assert.ok(readFrontend('hooks/useQuoteCategoryManager.ts').includes('useDebouncedValue'));
  assert.ok(readFrontend('components/ui/AssociationPickerField.tsx').includes('useDebouncedValue'));
  assert.ok(!readFrontend('components/admin/AdminQuoteProductsPanel.tsx').includes('AdminQuoteCategoriesTab'), 'Products panel must not duplicate Categories tab');
});
