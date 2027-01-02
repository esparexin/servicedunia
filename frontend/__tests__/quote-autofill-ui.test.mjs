import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { formatProductSpecifications, partitionSpecificationRows } from '../../packages/contracts/dist/esm/index.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const readFrontend = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('useSmartProductAutofill and QuoteProductAutofillBar reuse centralized debounce, AbortController, and non-overwriting apply', () => {
  const hook = readFrontend('hooks/useSmartProductAutofill.ts');
  const bar = readFrontend('components/admin/QuoteProductAutofillBar.tsx');
  const editor = readFrontend('components/admin/AdminQuoteProductEditor.tsx');

  assert.ok(hook.includes('useDebouncedValue') && hook.includes('AbortController'));
  assert.ok(hook.includes("status === 'new'") && !hook.includes('updateAdminQuoteProductStatus'));
  assert.ok(bar.includes('aria-expanded') && bar.includes('type="button"') && bar.includes('Non-Conflicting'));
  assert.ok(editor.includes('QuoteProductAutofillBar') && editor.includes('useSmartProductAutofill'));
});

test('public and admin specification components separate basic specs prominently and collapse technical details accessibly', () => {
  const specFields = readFrontend('components/admin/QuoteProductSpecFields.tsx');
  const specInput = readFrontend('components/admin/QuoteProductSpecInput.tsx');
  const catPicker = readFrontend('components/admin/AdminCategoryAttributePicker.tsx');
  const publicSpecs = readFrontend('components/quote/QuoteProductSpecsSection.tsx');
  const detailView = readFrontend('components/quote/QuoteProductDetailView.tsx');
  const metaFields = readFrontend('components/admin/QuoteProductMetadataFields.tsx');

  assert.ok(specFields.includes('<details') && specFields.includes('Technical &amp; Additional Specifications'));
  assert.ok(specFields.includes('inspectSpecificationCompatibility') && specFields.includes('Clear Incompatible Values'));
  assert.ok(specFields.includes('autoDeterminedSlugs') && specFields.includes('renderFieldGroups'));
  assert.ok(specInput.includes('validateSpecValueType') && specInput.includes('field.minValue'));
  assert.ok(catPicker.includes('useDebouncedValue') && catPicker.includes('<details'));
  assert.ok(publicSpecs.includes('partitionSpecificationRows') && publicSpecs.includes('<details') && publicSpecs.includes('Technical Details'));
  assert.ok(detailView.includes('formatProductSpecifications(product.specifications, product.specMetadata)'));
  assert.ok(!/<summary[^>]*>\s*<h[1-6]/i.test(publicSpecs));
  assert.ok(metaFields.includes('VerificationSourcesField') && metaFields.includes('lastVerifiedAt'));

  const formatted = formatProductSpecifications({
    'camera-shape': 'dome',
    resolution: '4mp',
    'lens-size': '3-6mm',
    'ir-night-vision-range': 30,
    'bnc-signal-format': '4-in-1',
    'ip-rating': 'ip67',
    warranty: '2 years',
  });
  const { basic, technical } = partitionSpecificationRows(formatted);
  assert.ok(basic.some((r) => r.key === 'resolution'));
  assert.ok(basic.some((r) => r.key === 'warranty'));
  assert.ok(technical.some((r) => r.key === 'bnc-signal-format'));
  assert.ok(technical.some((r) => r.key === 'ip-rating'));
});
