import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('AdminShell links to canonical Service Desk via AppSwitcher and SSOT config without duplicating /admin operational UIs', () => {
  const shell = readFrontend('components/admin/AdminShell.tsx');
  const switcher = readFrontend('components/admin/AppSwitcher.tsx');
  assert.ok(shell.includes('getAuthorizedAppSections') && shell.includes('AppSwitcher'));
  assert.ok(switcher.includes('buildDeskUrl') && switcher.includes('resolveAppEntryHref'));
  assert.ok(shell.includes('whitespace-nowrap shrink-0'));
  assert.ok(!shell.includes("href: '/admin/job-sheets'"));
  assert.ok(!shell.includes("href: '/admin/customers'"));

  const adminJobsPage = readFrontend('app/admin/job-sheets/page.tsx');
  const adminCustPage = readFrontend('app/admin/customers/page.tsx');
  assert.ok(adminJobsPage.includes('redirect(buildDeskUrl'));
  assert.ok(adminCustPage.includes('redirect(buildDeskUrl'));
});

test('Service Desk routes, DeskShell, host proxy, sticky action bar, and backend-driven config are wired cleanly', () => {
  const deskShell = readFrontend('components/desk/DeskShell.tsx');
  assert.ok(deskShell.includes('getAuthorizedAppSections') && deskShell.includes('APPS.DESK'));
  assert.ok(deskShell.includes('AppSwitcher'));
  assert.ok(!deskShell.includes('/admin/blogs'));

  const proxy = readFrontend('proxy.ts');
  assert.ok(proxy.includes('desk.servicedunia.com'));
  assert.ok(proxy.includes("'/desk/job-sheets'"));
  assert.ok(proxy.includes('LOCAL_HOSTS'), 'proxy must preserve localhost /desk/*');
  assert.ok(proxy.includes('isDeskPath'), 'proxy must allow /desk/* on primary domains and mark it noindex');
  assert.ok(!proxy.includes("if (!isDeskHost(hostname)) {\n    if (!LOCAL_HOSTS.has(hostname) && (pathname === '/desk'"), 'proxy must not block /desk/* on primary domains when NEXT_PUBLIC_DESK_ORIGIN is unset');
  assert.ok(proxy.includes('.vercel.app') && proxy.includes('X-Robots-Tag'), 'proxy must apply X-Robots-Tag noindex to Vercel and desk hosts');

  const nextConfig = readFrontend('next.config.ts');
  assert.ok(nextConfig.includes('Content-Security-Policy'));
  assert.ok(nextConfig.includes('X-Frame-Options'));
  assert.ok(nextConfig.includes("source: '/admin/:path*'"));

  const publicShell = readFrontend('components/layout/PublicShell.tsx');
  assert.ok(publicShell.includes("pathname.startsWith('/desk')"));

  const intake = readFrontend('components/admin/JobSheetIntakePanel.tsx');
  assert.ok(intake.includes('useDeskConfig'));
  const deviceStep = readFrontend('components/admin/DeviceStepSection.tsx');
  assert.ok(deviceStep.includes('matchingBrands'));

  const jobList = readFrontend('components/admin/JobSheetListPanel.tsx');
  const custPanel = readFrontend('components/admin/CustomerManagerPanel.tsx');
  const detailPanel = readFrontend('components/admin/JobSheetDetailPanel.tsx');
  assert.ok(!jobList.includes('StickyActionBar'), 'JobSheetListPanel should use PageHeader action without a blocking mobile bottom bar');
  assert.ok(!custPanel.includes('StickyActionBar'), 'CustomerManagerPanel should use PageHeader action without a blocking mobile bottom bar');
  assert.ok(detailPanel.includes('StickyActionBar'));
});

test('JobSheetIntakePanel requires customer search-first selection, fulfillment mode, and email confirmation', () => {
  const intake = readFrontend('components/admin/JobSheetIntakePanel.tsx');
  assert.ok(intake.includes('adminSearchCustomers'));
  assert.ok(intake.includes('emailConfirmedWithCustomer'));
  assert.ok(intake.includes('FULFILLMENT_MODES'));
  assert.ok(intake.includes('DEVICE_TYPES'));

  const printView = readFrontend('components/documents/JobSheetPrintView.tsx');
  assert.ok(!printView.includes('internalNotes'));
  assert.ok(!printView.includes('staffNotes'));
});

test('/jobsheet/[token] is isolated from analytics, indexing, caching, and navigation', () => {
  const shell = readFrontend('components/layout/PublicShell.tsx');
  assert.ok(shell.includes("/jobsheet"));

  const analytics = readFrontend('components/analytics/AnalyticsScripts.tsx');
  assert.ok(analytics.includes("/jobsheet"));

  const robots = readFrontend('app/robots.ts');
  assert.ok(robots.includes('/jobsheet/'));

  const nextConfig = readFrontend('next.config.ts');
  assert.ok(nextConfig.includes('/jobsheet/:path*'));
  assert.ok(nextConfig.includes('no-store'));

  const pageShell = readFrontend('app/jobsheet/[token]/page.tsx');
  assert.ok(pageShell.includes('index: false'));

  const view = readFrontend('components/public/PublicJobSheetView.tsx');
  assert.ok(view.includes('ApprovalConfirmDialog'));
  assert.ok(view.includes('confirmPublicJobSheetDecision'));

  const detail = readFrontend('components/admin/JobSheetDetailPanel.tsx');
  assert.ok(detail.includes('EstimateEditorPanel'));
  assert.ok(detail.includes('LifecycleHistoryPanel'));
  assert.ok(detail.includes('JobExpensesPanel'));
  assert.ok(detail.includes('BillingPaymentsPanel'));
  assert.ok(detail.includes('WarrantyDeliveryPanel'));
  assert.ok(detail.includes('BillReceiptPrintView'));
});

test('customer Job Sheet financials and printable documents never expose private purchase expenses', () => {
  const adminShell = readFrontend('components/admin/AdminShell.tsx');
  assert.ok(adminShell.includes('getAuthorizedAppSections'), 'AdminShell must use RBAC SSOT nav config');
  assert.ok(!adminShell.includes("href: '/admin/about'") && !adminShell.includes("href: '/admin/users'"));

  const settingsWorkspace = readFrontend('components/admin/AdminSettingsWorkspace.tsx');
  assert.ok(settingsWorkspace.includes('TabsNav') && settingsWorkspace.includes("id: 'about'") && settingsWorkspace.includes("id: 'users'"));
  assert.ok(settingsWorkspace.includes('superAdminOnly: true') && settingsWorkspace.includes('hidden={!isFormTab}'));
  assert.ok(readFrontend('app/admin/about/page.tsx').includes("redirect('/admin/settings?tab=about')"));
  assert.ok(readFrontend('app/admin/users/page.tsx').includes("redirect('/admin/settings?tab=users')"));
  assert.ok(readFrontend('components/ui/Tabs.tsx').includes('ArrowRight'));
  assert.ok(readFrontend('components/ui/CollapsibleSection.tsx').includes('<details'));

  const loginForm = readFrontend('components/auth/StaffLoginForm.tsx');
  const pwdField = readFrontend('components/auth/PasswordInputField.tsx');
  const formField = readFrontend('components/ui/FormField.tsx');
  const symptomSel = readFrontend('components/admin/SymptomPresetSelector.tsx');
  const deviceStep = readFrontend('components/admin/DeviceStepSection.tsx');
  const authHook = readFrontend('hooks/useAdminAuth.ts');
  const userPanel = readFrontend('components/admin/AdminUserManagerPanel.tsx');
  assert.ok(pwdField.includes('aria-pressed') && pwdField.includes('Show password'));
  assert.ok(pwdField.includes('FieldChrome') && formField.includes('export function FieldChrome'));
  assert.ok(symptomSel.includes('ChoiceChip') && deviceStep.includes('ChoiceChip'));
  assert.ok(loginForm.includes('PasswordInputField') && loginForm.includes('resolveDefaultStaffLandingPath'));
  assert.ok(authHook.includes('adminLogout'), 'Logout must revoke server tokenVersion via API');
  assert.ok(userPanel.includes('Deactivate') && userPanel.includes('PASSWORD_POLICY.MIN_LENGTH'));

  const billPrint = readFrontend('components/documents/BillReceiptPrintView.tsx');
  assert.ok(!billPrint.includes('actualPurchaseCost'));
  assert.ok(!billPrint.includes('expenses'));

  const deskConfig = readFrontend('components/desk/DeskConfigPanel.tsx');
  assert.ok(deskConfig.includes('role="tablist"') && deskConfig.includes('Brands Registry') && deskConfig.includes('Repair Models') && deskConfig.includes('Desk Settings'));
  assert.ok(deskConfig.includes('DeviceModelManagerSection') && deskConfig.includes('PublicationAuditModal') && deskConfig.includes("activeTab === 'settings'"));
  const modelMgr = readFrontend('components/desk/DeviceModelManagerSection.tsx');
  const modelForm = readFrontend('components/desk/DeviceModelForm.tsx');
  assert.ok(modelMgr.includes('DEVICE_MODEL') && modelMgr.includes('adminListModels') && modelForm.includes('AssociationPickerField'));

  const brandRow = readFrontend('components/desk/BrandRegistryRow.tsx');
  const brandMgr = readFrontend('components/desk/BrandManagerSection.tsx');
  const pubToolbar = readFrontend('components/admin/PublicationToolbar.tsx');
  const searchBar = readFrontend('components/ui/SearchFilterBar.tsx');
  assert.ok(brandRow.includes('aria-expanded={expanded}') && brandRow.includes('Save Models') && brandRow.includes('Website: Live') && brandRow.includes('Desk: Shown') && brandRow.includes('BrandRepairProfileFields'));
  assert.ok(!brandRow.includes('Edit Models'), 'BrandRegistryRow must not introduce an intermediate Edit Models step');
  assert.ok(brandMgr.includes('expandedId') && brandMgr.includes('useUnsavedChangesGuard') && brandMgr.includes('ConfirmDialog'));
  assert.ok(brandMgr.includes('iconOnly') && brandMgr.includes('showAuditButton={false}') && !brandMgr.includes('registered brand(s)'));
  assert.ok(pubToolbar.includes("filterVariant = 'select'") && pubToolbar.includes('collapsibleSearch = true'));
  assert.ok(searchBar.includes('collapsibleSearch') && searchBar.includes("filterVariant === 'select'"));

  const lifecycle = readFrontend('components/admin/LifecycleHistoryPanel.tsx');
  const warranty = readFrontend('components/admin/WarrantyDeliveryPanel.tsx');
  assert.ok(lifecycle.includes('<details') && warranty.includes('<details'));

  const publicFin = readFrontend('components/public/PublicJobSheetFinancials.tsx');
  assert.ok(!publicFin.includes('actualPurchaseCost'));
  assert.ok(!publicFin.includes('expenses'));
  assert.ok(publicFin.includes('nonGstNotice'));
  assert.ok(publicFin.includes('refundableCredit'));
});
