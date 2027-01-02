import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('CMS workflows expose knowledge base, troubleshooting, preview, FAQs, and business settings form', () => {
  const blogForm = `${readFrontend('components/admin/BlogFormPanel.tsx')}\n${readFrontend('components/admin/BlogFormSidebar.tsx')}`;
  assert.ok(blogForm.includes('knowledge_base'));
  assert.ok(blogForm.includes('troubleshooting'));
  assert.ok(blogForm.includes('quickAnswer'));
  assert.ok(blogForm.includes('imageAlt'));
  assert.ok(blogForm.includes("status: 'DRAFT'"));
  assert.ok(blogForm.includes('isSuperAdmin'));

  const svcForm = readFrontend('components/admin/ServiceFormPanel.tsx');
  const svcHelpers = readFrontend('components/admin/serviceFormHelpers.ts');
  assert.ok(svcHelpers.includes("status: 'DRAFT'"));
  assert.ok(svcForm.includes('isSuperAdmin'));
  assert.ok(svcForm.includes('ServiceCompatibilityFields'));

  const catManager = readFrontend('components/admin/CategoryManagerPanel.tsx');
  assert.ok(catManager.includes("status: 'DRAFT'"));
  assert.ok(catManager.includes('adminUpdateCategoryStatus'));

  const blogManager = readFrontend('components/admin/BlogManagerPanel.tsx');
  const blogCard = readFrontend('components/admin/BlogItemCard.tsx');
  const blogMeta = readFrontend('components/admin/BlogMetadataFields.tsx');
  const blogFormPanel = readFrontend('components/admin/BlogFormPanel.tsx');
  assert.ok(blogManager.includes('adminGetBlogPreview'));
  assert.ok(blogManager.includes('adminUpdateBlogStatus'));
  assert.ok(blogManager.includes('ModalDialog'));
  assert.ok(blogManager.includes('GuideContentRenderer'));
  assert.ok(blogCard.includes('Archive'));
  assert.ok(blogMeta.includes('safetyScope') && blogMeta.includes('dataPreservationNotice') && blogMeta.includes('verificationSources'));
  assert.ok(blogMeta.includes('reviewedBy') && blogMeta.includes('BlogAssociationsFields'));
  assert.ok(blogFormPanel.includes('Similar guides found') && blogFormPanel.includes('useDebouncedValue'));
  assert.ok(readFrontend('components/admin/BlogAssociationsFields.tsx').includes('AssociationPickerField'));

  const settingsForm = readFrontend('components/admin/BusinessSettingsForm.tsx');
  assert.ok(settingsForm.includes('adminUpdateSettings'));
  assert.ok(settingsForm.includes('gscVerification'));
});

test('public service and blog pages omit unnecessary search bars and enforce draft noindex guard', () => {
  const servicesPage = readFrontend('app/services/page.tsx');
  assert.ok(!servicesPage.includes('SearchFilterBar'), 'Public services page must not render a search bar');
  assert.ok(!servicesPage.includes('ServiceSearchClient'), 'Public services page must not mount ServiceSearchClient');
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'components/public/ServiceSearchClient.tsx')), 'Retired ServiceSearchClient must be removed');

  const archiveView = readFrontend('components/public/BlogArchiveView.tsx');
  assert.ok(!archiveView.includes('SearchFilterBar'), 'Public blog archive must not render a search bar');
  assert.ok(archiveView.includes('knowledge_base'));
  assert.ok(!archiveView.includes('includeArchived=true'), 'Public archive must expose PUBLISHED content only');

  const blogDetail = readFrontend('app/blog/[slug]/page.tsx');
  assert.ok(blogDetail.includes('noIndex: isHidden'));
  assert.ok(blogDetail.includes("blog.status === 'PUBLISHED'"));
  assert.ok(blogDetail.includes('notFound()'));
});
