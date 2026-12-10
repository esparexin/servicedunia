import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, CONTENT_TYPES, SEO_LIMITS } = require('../src/constants');
const { buildLaunchCatalogPayload } = require('../src/scripts/seedLaunchCatalogue');

test('launch catalogue strictly defaults every category and service to DRAFT without competitor leaks', () => {
  const { categories, services, blogs } = buildLaunchCatalogPayload();
  assert.ok(categories.length >= 12, 'Expected categories covering all 12 business divisions');
  assert.ok(services.length >= 16, 'Expected comprehensive Draft services across divisions');
  assert.ok(blogs.length >= 8, 'Expected Draft public content archive articles');

  const divisions = categories.map((c) => c.division.toLowerCase());
  const requiredDivisionFragments = [
    'laptop',
    'desktop',
    'macbook',
    'printer',
    'networking',
    'doorstep',
    'pickup',
    'spare parts',
    'annual maintenance',
    'cctv',
    'mobile',
    'rental',
  ];
  for (const fragment of requiredDivisionFragments) {
    assert.ok(divisions.some((d) => d.includes(fragment)), `Missing business division coverage: ${fragment}`);
  }

  for (const cat of categories) {
    assert.equal(cat.status, CONTENT_STATUS.DRAFT, `Category ${cat.slug} must start as DRAFT`);
    assert.ok(cat.seo.metaTitle.length <= SEO_LIMITS.TITLE_MAX, `Category ${cat.slug} title exceeds ${SEO_LIMITS.TITLE_MAX}`);
    assert.ok(cat.seo.metaDescription.length <= SEO_LIMITS.DESCRIPTION_MAX, `Category ${cat.slug} description exceeds ${SEO_LIMITS.DESCRIPTION_MAX}`);
    assert.ok(!/laptoprepairworld/i.test(JSON.stringify(cat)), `Competitor reference leaked in category ${cat.slug}`);
  }

  const categorySlugs = new Set(categories.map((c) => c.slug));
  for (const svc of services) {
    assert.equal(svc.status, CONTENT_STATUS.DRAFT, `Service ${svc.slug} must start as DRAFT`);
    assert.ok(categorySlugs.has(svc.categorySlug), `Service ${svc.slug} references unknown category ${svc.categorySlug}`);
    assert.ok(svc.seo.metaTitle.length <= SEO_LIMITS.TITLE_MAX, `Service ${svc.slug} title exceeds ${SEO_LIMITS.TITLE_MAX}`);
    assert.ok(svc.seo.metaDescription.length <= SEO_LIMITS.DESCRIPTION_MAX, `Service ${svc.slug} description exceeds ${SEO_LIMITS.DESCRIPTION_MAX}`);
    assert.ok(!/[₹]|\bRs\b/i.test(svc.price || ''), `Service ${svc.slug} must not hardcode public prices without owner approval`);
    assert.ok(!/laptoprepairworld/i.test(JSON.stringify(svc)), `Competitor reference leaked in service ${svc.slug}`);
  }

  const allowedBlogTypes = new Set(Object.values(CONTENT_TYPES));
  for (const post of blogs) {
    assert.equal(post.status, CONTENT_STATUS.DRAFT, `Blog ${post.slug} must start as DRAFT`);
    assert.ok(allowedBlogTypes.has(post.contentType), `Invalid contentType for ${post.slug}`);
    assert.ok(Array.isArray(post.tags) && post.tags.length > 0, `Archive article ${post.slug} must include tags`);
    assert.ok(post.seoTitle.length <= SEO_LIMITS.TITLE_MAX, `Blog ${post.slug} seoTitle exceeds ${SEO_LIMITS.TITLE_MAX}`);
    assert.ok(post.seoDescription.length <= SEO_LIMITS.DESCRIPTION_MAX, `Blog ${post.slug} seoDescription exceeds ${SEO_LIMITS.DESCRIPTION_MAX}`);
    assert.ok(!/laptoprepairworld/i.test(JSON.stringify(post)), `Competitor reference leaked in blog ${post.slug}`);
  }
});
