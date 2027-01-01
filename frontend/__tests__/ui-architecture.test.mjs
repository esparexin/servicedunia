import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

function listTsxFiles(dirRel) {
  const root = path.join(FRONTEND_ROOT, dirRel);
  const results = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      results.push(...listTsxFiles(path.join(dirRel, entry.name)));
    } else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
      results.push(path.relative(FRONTEND_ROOT, full));
    }
  }
  return results;
}

test('centralized UI primitives and hooks exist', () => {
  const required = [
    'components/ui/BrandLogo.tsx',
    'components/ui/Button.tsx',
    'components/ui/Card.tsx',
    'components/ui/DataTable.tsx',
    'components/ui/FormField.tsx',
    'components/ui/GalleryManagerField.tsx',
    'components/ui/ModalDialog.tsx',
    'components/ui/SearchFilterBar.tsx',
    'components/ui/StateBanner.tsx',
    'components/ui/StatusBadge.tsx',
    'hooks/useAdminAuth.ts',
    'hooks/useAsyncResource.ts',
    'hooks/useDebouncedValue.ts',
    'hooks/useModalDialog.ts',
    'hooks/useMutationFeedback.ts',
  ];

  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, rel)), `Missing shared module: ${rel}`);
  }
});

test('admin workspace avoids alert/confirm dialogs and raw localStorage token reads', () => {
  const adminFiles = [...listTsxFiles('app/admin'), ...listTsxFiles('components/admin')];
  for (const rel of adminFiles) {
    if (rel === 'app/admin/login/page.tsx') continue;
    const src = readFrontend(rel);
    assert.ok(!/\b(?:alert|confirm)\s*\(/.test(src), `Avoid blocking native alert/confirm in ${rel}`);
    assert.ok(!src.includes("localStorage.getItem('adminToken')"), `Use useAdminAuth() instead of raw token read in ${rel}`);
  }
});

test('PublicShell omits auto-popup and Header provides skip-link & ARIA attributes', () => {
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'components/DiagnosisPopup.tsx')), 'DiagnosisPopup must remain retired');

  const header = readFrontend('components/Header.tsx');
  assert.ok(header.includes('skip-link'), 'Header must provide a keyboard skip link');
  assert.ok(header.includes('aria-expanded'), 'Header mobile button must declare aria-expanded');
  assert.ok(header.includes('aria-controls'), 'Header mobile button must declare aria-controls');
  assert.ok(header.includes('aria-current'), 'Header links must mark current page with aria-current');
  assert.ok(/pointerdown/i.test(header) && header.includes('useModalDialog'), 'Header mobile menu must use centralized top-layer dialog and backdrop pointerdown close');
  assert.ok(header.includes('overscroll-y-contain') && header.includes('matchMedia'), 'Header mobile menu must isolate scroll chaining and close on desktop viewport change');

  const modalHook = readFrontend('hooks/useModalDialog.ts');
  assert.ok(modalHook.includes('acquirePageScrollLock') && modalHook.includes('touchmove') && modalHook.includes("behavior: 'instant'"), 'useModalDialog must centralize scroll lock, touch-scroll containment, and instant scroll restoration');
  assert.ok(!readFrontend('components/quote/QuoteFilterDialog.tsx').includes('document.body.style.overflow'), 'QuoteFilterDialog must delegate scroll lock to useModalDialog without duplicating body overflow code');

  const shell = readFrontend('components/layout/PublicShell.tsx');
  assert.ok(!shell.includes('DiagnosisPopup'), 'PublicShell must not mount intrusive auto-popup');
  assert.ok(shell.includes('id="main-content"'), 'PublicShell main landmark must expose #main-content target');
});

test('globals.css enforces keyboard-only skip-link, touch targets, modal overscroll containment, and responsive table rules', () => {
  const css = readFrontend('app/globals.css');
  assert.ok(css.includes('.skip-link:focus-visible'), 'Skip link must reveal only on keyboard focus-visible');
  assert.ok(css.includes('clip-path: inset(50%)'), 'Skip link must be visually clipped during normal browsing');
  assert.ok(css.includes('nav:not([aria-label="Breadcrumb"]) a'), 'Breadcrumbs must be excluded from 44px block-size distortion');
  assert.ok(css.includes('--target-size: 44px'), 'Coarse pointer touch target minimum missing');
  assert.ok(css.includes('overflow: hidden; overscroll-behavior: contain'), 'Modal backdrop scroll containment missing');
  assert.ok(css.includes('@container sd-table'), 'Container-query responsive table rules missing');
  assert.ok(css.includes('.sd-pill-track') && css.includes('flex: 0 0 auto'), 'Non-shrinking pill track CSS missing');
  assert.ok(css.includes('.sd-select') && css.includes('::-webkit-search-cancel-button'), 'Centralized select chevron and search cancel normalization missing');
  assert.ok(css.includes('.sd-floating-clearance'), 'Centralized floating CTA footer clearance rule missing');
  assert.ok(readFrontend('components/Footer.tsx').includes('sd-floating-clearance'), 'Footer must apply sd-floating-clearance to avoid floating CTA overlap');

  const filterBarSrc = readFrontend('components/ui/SearchFilterBar.tsx');
  assert.ok(filterBarSrc.includes('sd-pill-track') && filterBarSrc.includes('shrink-0'), 'SearchFilterBar filter pills must use sd-pill-track and shrink-0');

  const cardSrc = readFrontend('components/ui/Card.tsx');
  assert.ok(cardSrc.includes('<ol'), 'BreadcrumbNav must use semantic ordered list markup');
  assert.ok(cardSrc.includes('export function PageHeader'), 'Card.tsx must export shared PageHeader');
  for (const rel of [
    'components/admin/JobSheetListPanel.tsx',
    'components/admin/CustomerManagerPanel.tsx',
    'components/desk/DeskConfigPanel.tsx',
    'components/admin/AdminUserManagerPanel.tsx',
    'components/admin/ServiceManagerPanel.tsx',
    'components/admin/CategoryManagerPanel.tsx',
    'components/admin/BlogManagerPanel.tsx',
    'components/admin/InquiriesManagerPanel.tsx',
    'components/admin/AboutEditorPanel.tsx',
    'app/admin/dashboard/page.tsx',
    'app/admin/settings/page.tsx',
  ]) {
    assert.ok(readFrontend(rel).includes('<PageHeader'), `${rel} must reuse shared PageHeader`);
  }

  const layoutSrc = readFrontend('app/layout.tsx');
  assert.ok(layoutSrc.includes('Plus_Jakarta_Sans'), 'RootLayout must load Plus Jakarta Sans display font');
  assert.ok(css.includes('--font-display'), 'globals.css must wire --font-display heading font');
  assert.ok(css.includes('--brand-error'), 'globals.css must define semantic error tokens');
  assert.ok(css.includes('--brand-warning'), 'globals.css must define semantic warning tokens');
  assert.ok(css.includes('.sd-skeleton'), 'globals.css must define layout-stable skeleton shimmer');
});

test('branded electronics error views, route error boundaries, and clean public assets are present', () => {
  for (const rel of [
    'components/ui/ElectronicsIllustration.tsx',
    'components/ui/ErrorView.tsx',
    'components/ui/SkeletonPanel.tsx',
    'app/error.tsx',
    'app/global-error.tsx',
    'app/not-found.tsx',
    'app/admin/error.tsx',
    'app/desk/error.tsx',
    'app/jobsheet/[token]/error.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, rel)), `Missing error/UI component: ${rel}`);
  }

  for (const starter of ['file.svg', 'globe.svg', 'next.svg', 'vercel.svg', 'window.svg']) {
    assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'public', starter)), `Unused starter asset still present: ${starter}`);
  }
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'README.md')), 'Obsolete starter frontend/README.md must remain retired');

  for (const rel of [
    'components/admin/BillingPaymentsPanel.tsx',
    'components/admin/JobExpensesPanel.tsx',
    'components/admin/JobSheetDetailPanel.tsx',
    'components/public/PublicJobSheetFinancials.tsx',
  ]) {
    const src = readFrontend(rel);
    assert.ok(!/\b(?:text|bg|border)-(?:emerald|amber)-/.test(src), `${rel} must use --brand-* semantic tokens instead of hardcoded Tailwind colors`);
  }

  const banner = readFrontend('components/ui/StateBanner.tsx');
  assert.ok(banner.includes("'warning'"), 'StateBanner must support warning tone');
  const button = readFrontend('components/ui/Button.tsx');
  assert.ok(button.includes('aria-busy'), 'Button must expose aria-busy during loading');

  const globalErr = readFrontend('app/global-error.tsx');
  assert.ok(globalErr.includes("import './globals.css'"), 'global-error.tsx must import centralized globals.css');
  assert.ok(globalErr.includes('ErrorView'), 'global-error.tsx must reuse ErrorView instead of duplicating SVG/UI');
  assert.ok(globalErr.includes('resolveBoundaryError'), 'global-error.tsx must resolve boundary digest/status safely');
  for (const rel of ['app/error.tsx', 'app/admin/error.tsx', 'app/desk/error.tsx', 'app/jobsheet/[token]/error.tsx']) {
    const src = readFrontend(rel);
    assert.ok(src.includes('resolveBoundaryError'), `${rel} must use resolveBoundaryError instead of hardcoding 500/INTERNAL_ERROR`);
  }
});
