import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { summarizeCategoryAudit } = require('../src/scripts/auditCatalogueGaps.js');

test('summarizeCategoryAudit identifies missing, draft, navHidden, and missing-mapping services across 4 approved categories', () => {
  const categories = [
    { _id: 'c1', slug: 'laptop-repair', status: 'PUBLISHED', navVisible: true },
    { _id: 'c2', slug: 'desktop-repair', status: 'DRAFT', navVisible: true },
    { _id: 'c3', slug: 'macbook-repair', status: 'PUBLISHED', navVisible: true },
    { _id: 'c4', slug: 'data-recovery', status: 'PUBLISHED', navVisible: true },
  ];
  const brands = [{ _id: 'b1', slug: 'dell', name: 'Dell', publicStatus: 'PUBLISHED' }];
  const services = [
    {
      _id: 's1',
      slug: 'laptop-diagnosis-health-check-macherla',
      status: 'PUBLISHED',
      navVisible: true,
      deviceTypes: [],
      supportedBrands: [],
      supportedModelFamilies: [],
      symptomKeys: [],
    },
    {
      _id: 's2',
      slug: 'laptop-hinge-body-casing-repair-macherla',
      status: 'DRAFT',
      navVisible: true,
      deviceTypes: ['LAPTOP'],
      supportedBrands: ['b1'],
      supportedModelFamilies: [],
      symptomKeys: ['hinge_body_port'],
    },
  ];

  const report = summarizeCategoryAudit({ categories, services, brands });
  const laptop = report.categories['laptop-repair'];
  assert.equal(laptop.expectedCount, 13);
  assert.equal(laptop.publishedVisibleCount, 1);
  assert.equal(laptop.missingSlugs.length, 11);
  assert.deepEqual(laptop.unpublishedSlugs, [{ slug: 'laptop-hinge-body-casing-repair-macherla', status: 'DRAFT' }]);
  assert.equal(laptop.missingMappings.length, 1);
  assert.deepEqual(laptop.missingMappings[0].missingFields, [
    'deviceTypes',
    'supportedBrands',
    'supportedModelFamilies',
    'symptomKeys',
  ]);
  assert.equal(report.categories['desktop-repair'].expectedCount, 6);
  assert.equal(report.categories['macbook-repair'].expectedCount, 7);
  assert.equal(report.categories['data-recovery'].expectedCount, 5);
});
