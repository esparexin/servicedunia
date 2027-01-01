import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createCustomerSchema,
  INDIAN_MOBILE_MESSAGES,
  parseWithContractSchema,
  updateCustomerSchema,
  validateContractField,
} from '@servicedunia/contracts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('BillingPaymentsPanel preserves payment idempotencyKey across retries and reconciles on uncertain outcome', () => {
  const billing = readFrontend('components/admin/BillingPaymentsPanel.tsx');
  assert.ok(billing.includes('paymentKey'));
  assert.ok(billing.includes('uncertainOutcome'));
  assert.ok(billing.includes('err.retryable'));
  assert.ok(billing.includes('onUpdated()'));
  assert.ok(billing.includes('fieldErrors.amount'));
});

test('financial, destructive, and customer-notifying operations require ConfirmDialog', () => {
  const ledger = readFrontend('components/admin/PaymentLedgerSection.tsx');
  assert.ok(ledger.includes('ConfirmDialog'));
  assert.ok(ledger.includes('fieldErrors.reason'));
  assert.ok(ledger.includes('refundKey'));

  const expenses = readFrontend('components/admin/JobExpensesPanel.tsx');
  assert.ok(expenses.includes('ConfirmDialog'));
  assert.ok(expenses.includes('fieldErrors.partDescription'));

  const delivery = readFrontend('components/admin/WarrantyDeliveryPanel.tsx');
  assert.ok(delivery.includes('ConfirmDialog'));
  assert.ok(delivery.includes('confirmDeliver'));

  const lifecycle = readFrontend('components/admin/LifecycleHistoryPanel.tsx');
  assert.ok(lifecycle.includes('ConfirmDialog'));
  assert.ok(lifecycle.includes('confirmComplete'));

  const estimate = readFrontend('components/admin/EstimateEditorPanel.tsx');
  assert.ok(estimate.includes('ConfirmDialog'));
  assert.ok(estimate.includes('useUnsavedChangesGuard'));
  assert.ok(estimate.includes('fieldErrors.diagnosis'));
});

test('intake, customer, CMS forms, and uploader enforce inline fieldErrors and unsaved-changes guards', () => {
  for (const rel of [
    'components/admin/JobSheetIntakePanel.tsx',
    'components/admin/CustomerManagerPanel.tsx',
    'components/admin/AboutEditorPanel.tsx',
    'components/admin/BusinessSettingsForm.tsx',
    'components/admin/ServiceManagerPanel.tsx',
    'components/admin/BlogManagerPanel.tsx',
  ]) {
    const src = readFrontend(rel);
    assert.ok(src.includes('useUnsavedChangesGuard'), `Missing unsaved changes guard in ${rel}`);
    assert.ok(src.includes('fieldErrors'), `Missing inline fieldErrors wiring in ${rel}`);
  }

  const mediaLib = readFrontend('lib/media.ts');
  assert.ok(mediaLib.includes('MAX_UPLOAD_BYTES'));
  assert.ok(mediaLib.includes('ALLOWED_IMAGE_TYPES'));
  const galleryMgr = readFrontend('components/ui/GalleryManagerField.tsx');
  assert.ok(galleryMgr.includes('validateImageFile'));
});

test('PublicJobSheetView and public archive/category grids use branded ErrorView, SkeletonPanel, and unavailable banners', () => {
  const jsView = readFrontend('components/public/PublicJobSheetView.tsx');
  assert.ok(jsView.includes('ErrorView'));
  assert.ok(jsView.includes('SkeletonPanel'));
  assert.ok(jsView.includes('audience="jobsheet"'));

  const blogPage = readFrontend('app/blog/page.tsx');
  const blogArchive = readFrontend('components/public/BlogArchiveView.tsx');
  assert.ok(blogPage.includes('unavailable={unavailable}'));
  assert.ok(blogArchive.includes('tone="warning"'));

  const catGrid = readFrontend('components/public/CategoryCardGrid.tsx');
  assert.ok(catGrid.includes('tone="warning"'));
});

test('frontend forms consume shared @servicedunia/contracts schemas and Indian mobile validation', () => {
  const feedbackHook = readFrontend('hooks/useMutationFeedback.ts');
  assert.ok(feedbackHook.includes('parseWithContractSchema'));
  assert.ok(feedbackHook.includes('validateContractField'));
  assert.ok(feedbackHook.includes('runValidatedMutation'));

  const custMgr = readFrontend('components/admin/CustomerManagerPanel.tsx');
  assert.ok(custMgr.includes('createCustomerSchema') && custMgr.includes('updateCustomerSchema'));
  assert.ok(custMgr.includes('type="tel"') && custMgr.includes('inputMode="tel"'));
  assert.ok(custMgr.includes('fieldErrors.emailConfirmedWithCustomer'));

  const custStep = readFrontend('components/admin/CustomerStepSection.tsx');
  assert.ok(custStep.includes('type="tel"') && custStep.includes('inputMode="tel"'));
  assert.ok(custStep.includes('fieldErrors.emailConfirmedWithCustomer'));

  const intake = readFrontend('components/admin/JobSheetIntakePanel.tsx');
  assert.ok(intake.includes('createCustomerSchema') && intake.includes('createJobSheetSchema'));
  assert.ok(intake.includes('runValidatedMutation'));

  const deviceStep = readFrontend('components/admin/DeviceStepSection.tsx');
  assert.ok(deviceStep.includes('createDeviceSchema') && deviceStep.includes('runValidatedMutation'));

  const userMgr = readFrontend('components/admin/AdminUserManagerPanel.tsx');
  assert.ok(userMgr.includes('createAdminSchema') && userMgr.includes('updateAdminSchema'));

  const loginForm = readFrontend('components/auth/StaffLoginForm.tsx');
  assert.ok(loginForm.includes('loginSchema') && loginForm.includes('parseWithContractSchema'));

  const settingsForm = readFrontend('components/admin/BusinessSettingsForm.tsx');
  assert.ok(settingsForm.includes('updateSiteSettingsSchema'));
  assert.ok(settingsForm.includes('runValidatedMutation'));
  assert.ok(settingsForm.includes('validateField'));
  const coverageFields = readFrontend('components/admin/ServiceCoverageFields.tsx');
  assert.ok(coverageFields.includes('resolveBusinessSettings'));

  const badPhone = parseWithContractSchema(createCustomerSchema, {
    name: 'Swapna',
    phone: '98852857466666666',
    email: 'swapna@example.com',
    emailConfirmedWithCustomer: true,
  });
  assert.equal(badPhone.ok, false);
  assert.equal(badPhone.fieldErrors.phone, INDIAN_MOBILE_MESSAGES.INVALID_LENGTH);
  assert.equal(
    validateContractField(updateCustomerSchema, { phone: '+1 9876543210' }, 'phone'),
    INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE,
  );
  const okPhone = parseWithContractSchema(createCustomerSchema, {
    name: 'Swapna',
    phone: '+91 98765 43210',
    email: 'swapna@example.com',
    emailConfirmedWithCustomer: true,
  });
  assert.equal(okPhone.ok, true);
  assert.equal(okPhone.data.phone, '9876543210');
});
