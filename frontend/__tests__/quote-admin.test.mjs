import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const readFrontend = (relPath) => fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');

test('AdminShell exposes Quotations, Quote Catalogue, Quote Master Data, and Quote CSV Imports routes', () => {
  const shell = readFrontend('components/admin/AdminShell.tsx');
  for (const route of ['/admin/quotations', '/admin/quote-products', '/admin/quote-master-data', '/admin/quote-imports']) {
    assert.ok(shell.includes(route), `AdminShell missing ${route}`);
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app', route.slice(1), 'page.tsx')));
  }
});

test('Admin quote panels enforce SUPER_ADMIN gates, debounce, AbortController, ConfirmDialog, and no native popups', () => {
  const quotations = readFrontend('components/admin/AdminQuotationsPanel.tsx');
  const quotationDetail = readFrontend('components/admin/AdminQuotationDetailModal.tsx');
  const products = readFrontend('components/admin/AdminQuoteProductsPanel.tsx');
  const imports = readFrontend('components/admin/AdminQuoteImportsPanel.tsx');

  assert.ok(quotations.includes('useDebouncedValue') && quotations.includes('AbortController'));
  assert.ok(quotationDetail.includes('ConfirmDialog') && quotationDetail.includes('QuotePriceResolveForm'));
  assert.ok(products.includes('ROLES.SUPER_ADMIN') && products.includes('ConfirmDialog'));
  assert.ok(imports.includes('ConfirmDialog') && !imports.includes('alert(') && !imports.includes('confirm('));
});
