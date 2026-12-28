import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, SEO_LIMITS } = require('../src/constants');
const { DEFAULT_COMMON_PROBLEM_PRESETS, DEFAULT_DEVICE_BRANDS, buildBrandSlug } = require('../src/services/deskConfigDefaults');
const { buildLaunchCatalogPayload } = require('../src/scripts/seedLaunchCatalogue');

const LAUNCH_DIVISIONS = new Set(['laptop-repair', 'macbook-repair', 'desktop-repair', 'data-recovery']);
const NON_LAUNCH_SLUGS = new Set([
  'printer-paper-jam-streaks-wifi-troubleshooting',
  'cctv-maintenance-checklist-dvr-storage-mobile-view',
]);

test('44-guide archive covers all 22 symptoms and 37 launch services without policy leaks', () => {
  const { services, blogs } = buildLaunchCatalogPayload();
  assert.equal(blogs.length, 44, 'Expected consolidated 44-guide DRAFT inventory');

  const serviceSlugs = new Set(services.map((s) => s.slug));
  const brandSlugs = new Set(DEFAULT_DEVICE_BRANDS.map((b) => buildBrandSlug(b.name)));
  const seenSlugs = new Set();

  for (const post of blogs) {
    assert.ok(!seenSlugs.has(post.slug), `Duplicate guide slug: ${post.slug}`);
    seenSlugs.add(post.slug);
    assert.equal(post.status, CONTENT_STATUS.DRAFT, `Guide ${post.slug} must seed as DRAFT`);
    assert.ok(post.seoTitle.length <= SEO_LIMITS.TITLE_MAX, `seoTitle > 70 on ${post.slug}`);
    assert.ok(post.seoDescription.length <= SEO_LIMITS.DESCRIPTION_MAX, `seoDescription > 160 on ${post.slug}`);
    assert.ok((post.tags || []).length <= 15, `tags > 15 on ${post.slug}`);

    for (const rs of post.relatedServiceSlugs || []) {
      assert.ok(serviceSlugs.has(rs), `Unknown relatedServiceSlug "${rs}" in ${post.slug}`);
    }
    for (const rb of post.relatedBrandSlugs || []) {
      assert.ok(brandSlugs.has(rb), `Unknown relatedBrandSlug "${rb}" in ${post.slug}`);
    }
    if (post.topic) {
      assert.ok(Array.isArray(post.verificationSources) && post.verificationSources.length > 0, `Expected verificationSources on ${post.slug}`);
      assert.ok(post.safetyScope, `Expected safetyScope on ${post.slug}`);
      assert.equal(post.reviewedBy, undefined, `Must not fabricate reviewedBy in seed data (${post.slug})`);
      assert.equal(post.lastVerifiedAt, undefined, `Must not fabricate lastVerifiedAt in seed data (${post.slug})`);
    }

    if (!NON_LAUNCH_SLUGS.has(post.slug)) {
      assert.ok(post.quickAnswer && post.quickAnswer.length <= 400, `Missing/long quickAnswer on ${post.slug}`);
      assert.ok(!/doorstep|pickup\s*&\s*delivery|pickup-delivery|\bAMC\b/i.test(`${post.title} ${post.content} ${(post.tags || []).join(' ')}`), `Removed policy claim leaked in ${post.slug}`);
      if (!post.slug.startsWith('case-study-')) {
        assert.ok((post.faqItems || []).length >= 3, `Expected >= 3 FAQs on ${post.slug}`);
      }
    }
  }

  const allGuideTags = new Set(blogs.flatMap((b) => b.tags || []));
  for (const preset of DEFAULT_COMMON_PROBLEM_PRESETS) {
    const tag = preset.key.replace(/_/g, '-');
    assert.ok(allGuideTags.has(tag), `No guide covers symptom preset "${preset.key}" (${tag})`);
  }

  const launchServices = services.filter((s) => LAUNCH_DIVISIONS.has(s.categorySlug));
  assert.equal(launchServices.length, 37);
  for (const svc of launchServices) {
    const symTags = new Set((svc.symptomKeys || []).map((k) => k.replace(/_/g, '-')));
    const matched = blogs.some(
      (b) => (b.relatedServiceSlugs || []).includes(svc.slug) || (b.tags || []).some((t) => symTags.has(t)),
    );
    assert.ok(matched, `Launch service ${svc.slug} has no matching guide`);
  }
});
