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
]);

test('62-guide archive covers all 27 symptoms, 37 launch services, and 13 CCTV guides without policy leaks', () => {
  const { services, blogs } = buildLaunchCatalogPayload();
  assert.equal(blogs.length, 62, 'Expected consolidated 62-guide DRAFT inventory (49 non-CCTV + 13 CCTV)');

  const serviceSlugs = new Set(services.map((s) => s.slug));
  const brandSlugs = new Set(DEFAULT_DEVICE_BRANDS.map((b) => buildBrandSlug(b.name)));
  const seenSlugs = new Set();
  let cctvGuideCount = 0;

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

    const isCctvGuide = (post.tags || []).includes('cctv-service');
    if (isCctvGuide) cctvGuideCount += 1;

    if (!NON_LAUNCH_SLUGS.has(post.slug)) {
      if (Array.isArray(post.verificationSources)) {
        assert.ok(post.verificationSources.every((s) => s.label && /^https?:\/\//.test(s.url)), `Invalid verificationSources in ${post.slug}`);
      }
      assert.ok(post.quickAnswer && post.quickAnswer.length <= 400, `Missing/long quickAnswer on ${post.slug}`);
      if (!isCctvGuide) {
        assert.ok(!/doorstep|pickup\s*&\s*delivery|pickup-delivery|\bAMC\b/i.test(`${post.title} ${post.content} ${(post.tags || []).join(' ')}`), `Removed policy claim leaked in ${post.slug}`);
      } else {
        assert.ok(!/[₹]|\bRs\.?\s*\d/i.test(`${post.title} ${post.content}`), `CCTV guide ${post.slug} must not invent pricing`);
      }
      if (!post.slug.startsWith('case-study-')) {
        assert.ok((post.faqItems || []).length >= 3, `Expected >= 3 FAQs on ${post.slug}`);
      }
    }
  }
  assert.equal(cctvGuideCount, 13, 'Expected 13 comprehensive CCTV & Surveillance guides');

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

  const cctvServices = services.filter((s) => s.categorySlug === 'cctv-service');
  assert.equal(cctvServices.length, 8, 'Expected 8 comprehensive CCTV services');
  for (const svc of cctvServices) {
    assert.ok(svc.deviceTypes.includes('CCTV'), `CCTV service ${svc.slug} must include CCTV deviceType`);
    assert.ok((svc.faqItems || []).length >= 3, `CCTV service ${svc.slug} must include >= 3 FAQs`);
  }
});
