import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { STAFF_NAVIGATION_CONFIG } from '@servicedunia/contracts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const readFrontend = (relPath) => fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');

test('AdminShell & SSOT config expose Quotations, Quote Catalogue, Quote Master Data, and Quote CSV Imports routes', () => {
  const shell = readFrontend('components/admin/AdminShell.tsx');
  assert.ok(shell.includes('getAuthorizedAppSections'));
  const allHrefs = new Set(STAFF_NAVIGATION_CONFIG.flatMap((s) => s.items.map((i) => i.href)));
  for (const route of ['/admin/quotations', '/admin/quote-products', '/admin/quote-master-data', '/admin/quote-imports']) {
    assert.ok(allHrefs.has(route), `STAFF_NAVIGATION_CONFIG missing ${route}`);
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app', route.slice(1), 'page.tsx')));
  }
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/admin/quotations/[id]/page.tsx')));
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/admin/quote-products/new/page.tsx')));
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/admin/quote-products/[id]/page.tsx')));
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/admin/quote-master-data/templates/[id]/page.tsx')));
});

test('Admin quote panels enforce RBAC gates, debounce, AbortController, ConfirmDialog, and no native popups', () => {
  const quotations = readFrontend('components/admin/AdminQuotationsPanel.tsx');
  const quotationDetail = readFrontend('components/admin/AdminQuotationDetailView.tsx');
  const products = `${readFrontend('components/admin/AdminQuoteProductsPanel.tsx')}\n${readFrontend('components/admin/AdminQuoteProductsTab.tsx')}`;
  const productEditor = readFrontend('components/admin/AdminQuoteProductEditor.tsx');
  const masterPanel = readFrontend('components/admin/AdminQuoteMasterDataPanel.tsx');
  const masterRowEditor = readFrontend('components/admin/AdminQuoteMasterRowEditor.tsx');
  const templateEditor = readFrontend('components/admin/AdminQuoteTemplateEditor.tsx');
  const imports = readFrontend('components/admin/AdminQuoteImportsPanel.tsx');

  const iconLib = readFrontend('components/ui/Icons.tsx');
  assert.ok(iconLib.includes('PencilIcon') && iconLib.includes('EyeIcon') && iconLib.includes('HistoryIcon') && iconLib.includes('GearIcon') && iconLib.includes('ArrowLeftIcon'));
  assert.ok(quotations.includes('useDebouncedValue') && quotations.includes('AbortController'));
  assert.ok(quotations.includes('collapsibleSearch') && quotations.includes('filterVariant="select"'));
  assert.ok(quotationDetail.includes('ConfirmDialog') && quotationDetail.includes('QuotePriceResolveForm') && quotationDetail.includes('ArrowLeftIcon'));
  assert.ok(products.includes('PERMISSIONS.QUOTE_PRODUCTS_PUBLISH') && products.includes('ConfirmDialog'));
  assert.ok(products.includes('PUBLICATION_STATUS_FILTERS') && products.includes('collapsibleSearch'));
  assert.ok(productEditor.includes('useUnsavedChangesGuard') && productEditor.includes('MobileActionBar'));
  assert.ok(masterPanel.includes('AdminQuoteMasterRowEditor') && masterPanel.includes('/admin/quote-master-data/templates/') && masterPanel.includes('PencilIcon'));
  assert.ok(masterRowEditor.includes('updateMasterUnit') && masterRowEditor.includes('updateMasterModel') && masterRowEditor.includes('updateMasterAttribute'));
  assert.ok(templateEditor.includes('updateFormTemplate') && templateEditor.includes('useUnsavedChangesGuard') && templateEditor.includes('MobileActionBar'));
  assert.ok(imports.includes('ConfirmDialog') && !imports.includes('alert(') && !imports.includes('confirm('));
});

test('Admin quote product editor preserves multi_select specs, multi-category assignments, variant options, and full selector pagination', () => {
  const adminApi = readFrontend('lib/quote-admin-api.ts');
  const formHelper = readFrontend('lib/quote-product-form.ts');
  const specFields = `${readFrontend('components/admin/QuoteProductSpecFields.tsx')}\n${readFrontend('components/admin/QuoteProductSpecInput.tsx')}`;
  const formBody = readFrontend('components/admin/AdminQuoteProductFormBody.tsx');
  const variantSection = readFrontend('components/admin/QuoteProductVariantSection.tsx');
  const productEditor = readFrontend('components/admin/AdminQuoteProductEditor.tsx');
  const templateEditor = readFrontend('components/admin/AdminQuoteTemplateEditor.tsx');

  assert.ok(adminApi.includes('fetchAllAdminQuoteCategories') && adminApi.includes('fetchAllAdminQuoteBrands') && adminApi.includes('fetchAllAdminQuoteProducts'));
  assert.ok(formHelper.includes('categoryIds: product?.categories?.map') && formHelper.includes('categoryIds: values.categoryIds'));
  assert.ok(specFields.includes("field.valueType === 'multi_select'") && specFields.includes('Array.isArray(val)'));
  assert.ok(specFields.includes("field.slug === 'warranty'"));
  assert.ok(formBody.includes('Primary Category') && formBody.includes('Additional Categories'));
  assert.ok(variantSection.includes('f.isVariantOption') && variantSection.includes('options: cleanedOptions'));
  assert.ok(productEditor.includes('fetchAllAdminQuoteCategories') && productEditor.includes('fetchAllAdminQuoteProducts'));
  assert.ok(templateEditor.includes('fetchAllAdminQuoteCategories'));
  assert.ok(formBody.includes("c.status !== CONTENT_STATUS.PUBLISHED ? ` (${c.status})` : ''"));
  assert.ok(specFields.includes("field.valueType === 'select' || field.valueType === 'text'") && specFields.includes('(legacy value)'));
});

test('Phase 2 template editor and master options preserve overrides, rules, and specReviewRequired indicators', () => {
  const tplFields = readFrontend('components/admin/AdminQuoteTemplateFieldsEditor.tsx');
  const tplOverrides = readFrontend('components/admin/AdminQuoteTemplateFieldOverrides.tsx');
  const attrRules = readFrontend('components/admin/QuoteAttributeRuleFields.tsx');
  const masterOpts = readFrontend('lib/quote-master-options.ts');
  const productsTab = readFrontend('components/admin/AdminQuoteProductsTab.tsx');
  const productEditor = readFrontend('components/admin/AdminQuoteProductEditor.tsx');

  for (const fieldKey of ['defaultValue', 'unitIdOverride', 'optionsOverride', 'conditionalRuleOverride']) {
    assert.ok(tplFields.includes(fieldKey), `AdminQuoteTemplateFieldsEditor missing ${fieldKey}`);
  }
  assert.ok(tplOverrides.includes('unitIdOverride') && tplOverrides.includes('conditionalRuleOverride'));
  assert.ok(attrRules.includes('dependsOnSlug') && attrRules.includes('validationRegex'));
  assert.ok(masterOpts.includes('parseAttributeOptionsInput') && masterOpts.includes('existingMatch?.value'));
  assert.ok(productsTab.includes('Review Specs') && productEditor.includes('specReviewRequired'));
});

test('Phase 3 nested category tree, SSOT grouped nav, brands page, product metadata, and features are wired', async () => {
  const allHrefs = new Set(STAFF_NAVIGATION_CONFIG.flatMap((s) => s.items.map((i) => i.href)));
  for (const route of ['/admin/quote-categories', '/admin/brands']) {
    assert.ok(allHrefs.has(route), `STAFF_NAVIGATION_CONFIG missing ${route}`);
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app', route.slice(1), 'page.tsx')));
  }
  assert.ok(STAFF_NAVIGATION_CONFIG.some((s) => s.label === 'ServiceDunia') && STAFF_NAVIGATION_CONFIG.some((s) => s.label === 'Smart Quote'));

  const { buildCategoryTreeNodes, getDescendantIdSet } = await import('../lib/quote-category-tree.ts');
  const sampleCats = [
    { id: 'c1', name: 'CCTV & Surveillance', slug: 'cctv', parentId: null, displayOrder: 0, status: 'PUBLISHED', createdAt: '', updatedAt: '' },
    { id: 'c2', name: 'CCTV Cameras', slug: 'cctv-cameras', parentId: 'c1', displayOrder: 0, status: 'DRAFT', createdAt: '', updatedAt: '' },
    { id: 'c3', name: 'Solar Cameras', slug: 'solar-cameras', parentId: 'c2', displayOrder: 0, status: 'PUBLISHED', createdAt: '', updatedAt: '' },
  ];
  const filtered = buildCategoryTreeNodes(sampleCats, new Set(), 'solar');
  assert.deepEqual(filtered.map((n) => [n.category.slug, n.depth]), [['cctv', 0], ['cctv-cameras', 1], ['solar-cameras', 2]]);
  assert.equal(filtered[2].unpublishedParentWarning, true);
  const blocked = getDescendantIdSet('c1', sampleCats);
  assert.deepEqual([...blocked].sort(), ['c1', 'c2', 'c3']);

  const productsPanel = `${readFrontend('components/admin/AdminQuoteProductsPanel.tsx')}\n${readFrontend('components/admin/AdminQuoteProductsTab.tsx')}`;
  const productMeta = readFrontend('components/admin/QuoteProductMetadataFields.tsx');
  const productForm = readFrontend('lib/quote-product-form.ts');
  const specsSec = readFrontend('components/quote/QuoteProductSpecsSection.tsx');
  assert.ok(productsPanel.includes('AdminQuoteProductFilters'));
  assert.ok(productMeta.includes('compatibleModelIds') && productMeta.includes('featuresText'));
  assert.ok(productForm.includes('modelId:') && productForm.includes('unitId:') && productForm.includes('features,'));
  assert.ok(specsSec.includes('Key Features'));
});

test('Phase 5 Smart Quote Rules builder and customer cart recommendation actions are wired', () => {
  const allHrefs = new Set(STAFF_NAVIGATION_CONFIG.flatMap((s) => s.items.map((i) => i.href)));
  assert.ok(allHrefs.has('/admin/quote-rules'));
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/admin/quote-rules/page.tsx')));

  const rulesPanel = readFrontend('components/admin/AdminQuoteRulesPanel.tsx');
  const ruleForm = readFrontend('components/admin/AdminQuoteRuleForm.tsx');
  const condEditor = readFrontend('components/admin/QuoteRuleConditionsEditor.tsx');
  const rulesHook = readFrontend('hooks/usePublicQuoteRules.ts');
  const compatHook = readFrontend('hooks/useQuoteCompatibility.ts');
  const compatNotice = readFrontend('components/quote/QuoteCompatibilityNotice.tsx');
  const cctvLinks = readFrontend('components/quote/QuoteProductCctvLinks.tsx');

  assert.ok(rulesPanel.includes('useDebouncedValue') && rulesPanel.includes('ConfirmDialog') && rulesPanel.includes('PERMISSIONS.QUOTE_RULES_PUBLISH'));
  assert.ok(ruleForm.includes('QuoteRuleConditionsEditor') && ruleForm.includes('quantityRatio'));
  assert.ok(condEditor.includes('QUOTE_RULE_OPERATORS'));
  assert.ok(rulesHook.includes('fetchPublicQuoteRules') && rulesHook.includes("status: 'error'"));
  assert.ok(compatHook.includes('resolveSmartQuoteFindings') && compatHook.includes('usePublicQuoteRules'));
  assert.ok(cctvLinks.includes('resolveSmartQuoteFindings') && cctvLinks.includes('usePublicQuoteRules'));
  assert.ok(compatNotice.includes("mode === 'error'") && compatNotice.includes('alreadyInCart') && compatNotice.includes('onAddProduct(prod, vid, recQty)'));

  const masterApi = readFrontend('lib/quote-master-api.ts');
  assert.ok(masterApi.includes('{ items } satisfies CategoryAttributeAssignInput'));
});
