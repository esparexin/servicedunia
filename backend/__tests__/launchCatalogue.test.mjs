import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, CONTENT_TYPES, ROLES, SEO_LIMITS } = require('../src/constants');
const { DEFAULT_COMMON_PROBLEM_PRESETS, DEFAULT_DEVICE_BRANDS, buildBrandSlug } = require('../src/services/deskConfigDefaults');
const { buildLaunchCatalogPayload, seedLaunchCatalogue } = require('../src/scripts/seedLaunchCatalogue');

test('launch catalogue strictly defaults every category and service to DRAFT without competitor leaks', () => {
  const { categories, services, blogs } = buildLaunchCatalogPayload();
  assert.ok(categories.length >= 12, 'Expected categories covering all 12 business divisions');
  assert.ok(services.length >= 16, 'Expected comprehensive Draft services across divisions');
  assert.ok(blogs.length >= 18, 'Expected expanded Draft public content archive articles');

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

test('seedLaunchCatalogue executes idempotently without deletes or overwriting existing owner-edited records', async () => {
  const makeStore = (keyField) => {
    const rows = [];
    let counter = 0;
    return {
      rows,
      findOne: (query) => ({
        select: async () => rows.find((item) => item[keyField] === query[keyField]) || null,
      }),
      create: async (doc) => {
        const saved = { _id: `${keyField}-${++counter}`, ...doc };
        rows.push(saved);
        return saved;
      },
      deleteMany: async () => {
        throw new Error('deleteMany must never be called during catalogue seeding');
      },
    };
  };

  const models = {
    Admin: makeStore('email'),
    Setting: {
      rows: [],
      findOne: async function () {
        return this.rows[0] || null;
      },
      create: async function (doc) {
        this.rows.push(doc);
        return doc;
      },
    },
    DeviceBrand: makeStore('slug'),
    Category: makeStore('slug'),
    Service: makeStore('slug'),
    Blog: makeStore('slug'),
  };
  const env = { ADMIN_EMAIL: 'owner@servicedunia.com', ADMIN_PASSWORD: 'StrongTestPassword1!' };

  assert.ok(!env.ADMIN_PASSWORD.includes('test-short'));
  await assert.rejects(
    () => seedLaunchCatalogue({ dryRun: false, env: { ADMIN_EMAIL: 'new@servicedunia.com', ADMIN_PASSWORD: 'short' }, models, connect: async () => {}, disconnect: async () => {} }),
    /15\+ characters/,
  );

  const firstRun = await seedLaunchCatalogue({ dryRun: false, env, models, connect: async () => {}, disconnect: async () => {} });

  assert.equal(firstRun.adminBootstrapped, true);
  assert.equal(firstRun.settingsInitialized, true);
  assert.equal(models.Admin.rows[0].role, ROLES.SUPER_ADMIN);
  assert.ok(firstRun.categoriesCreated >= 12);
  assert.equal(firstRun.categoriesSkipped, 0);

  models.DeviceBrand.rows[0].publicStatus = CONTENT_STATUS.PUBLISHED;
  models.Category.rows[0].status = CONTENT_STATUS.PUBLISHED;
  models.Category.rows[0].name = 'Owner Edited Category Title';
  models.Service.rows[0].status = CONTENT_STATUS.PUBLISHED;
  models.Blog.rows[0].status = CONTENT_STATUS.ARCHIVED;

  const secondRun = await seedLaunchCatalogue({ dryRun: false, env, models, connect: async () => {}, disconnect: async () => {} });

  assert.equal(secondRun.adminBootstrapped, false);
  assert.equal(secondRun.settingsInitialized, false);
  assert.equal(secondRun.brandsCreated, 0);
  assert.equal(secondRun.brandsSkipped, models.DeviceBrand.rows.length);
  assert.equal(secondRun.categoriesCreated, 0);
  assert.equal(secondRun.servicesCreated, 0);
  assert.equal(secondRun.blogsCreated, 0);
  assert.equal(secondRun.categoriesSkipped, models.Category.rows.length);
  assert.equal(secondRun.servicesSkipped, models.Service.rows.length);
  assert.equal(secondRun.blogsSkipped, models.Blog.rows.length);
  assert.equal(models.DeviceBrand.rows[0].publicStatus, CONTENT_STATUS.PUBLISHED);
  assert.equal(models.Category.rows[0].status, CONTENT_STATUS.PUBLISHED);
  assert.equal(models.Category.rows[0].name, 'Owner Edited Category Title');
  assert.equal(models.Service.rows[0].status, CONTENT_STATUS.PUBLISHED);
  assert.equal(models.Blog.rows[0].status, CONTENT_STATUS.ARCHIVED);
});

test('laptop-repair seed catalogue uses canonical slugs, SSOT brands, model families, and symptoms', () => {
  const { services } = buildLaunchCatalogPayload();
  const laptopServices = services.filter((s) => s.categorySlug === 'laptop-repair');
  assert.equal(laptopServices.length, 16, 'Expected 16 grouped Laptop Repair seed entries');

  const canonicalSlugs = [
    'chip-level-laptop-motherboard-repair-macherla',
    'laptop-screen-display-replacement-macherla',
    'laptop-battery-charger-dc-jack-repair',
    'laptop-keyboard-trackpad-repair-macherla',
    'laptop-overheating-fan-cooling-service-macherla',
    'laptop-gaming-gpu-thermal-repair-macherla',
    'laptop-bios-firmware-boot-recovery-macherla',
    'laptop-touchscreen-digitizer-repair-macherla',
  ];
  const slugSet = new Set(laptopServices.map((s) => s.slug));
  for (const slug of canonicalSlugs) {
    assert.ok(slugSet.has(slug), `Canonical slug missing: ${slug}`);
  }
  assert.ok(!slugSet.has('laptop-keyboard-trackpad-hinge-repair'), 'Legacy hinge-keyboard slug must be replaced');
  assert.ok(!slugSet.has('laptop-overheating-fan-liquid-spill-service'), 'Legacy overheating-spill slug must be replaced');

  const brandBySlug = new Map(DEFAULT_DEVICE_BRANDS.map((b) => [buildBrandSlug(b.name), b]));
  const presetKeys = new Set(DEFAULT_COMMON_PROBLEM_PRESETS.map((p) => p.key));

  for (const svc of laptopServices) {
    assert.ok(!svc.brandSlugs.includes('apple'), `Laptop service ${svc.slug} must keep Apple under MacBook Repair`);
    const canonicalFamilies = new Set();
    for (const bs of svc.brandSlugs) {
      const brand = brandBySlug.get(bs);
      assert.ok(brand, `Unknown brandSlug ${bs} in ${svc.slug}`);
      for (const mf of brand.modelFamilies || []) canonicalFamilies.add(mf.name.toLowerCase());
    }
    for (const sk of svc.symptomKeys || []) {
      assert.ok(presetKeys.has(sk), `Unknown symptomKey ${sk} in ${svc.slug}`);
    }
    for (const famName of svc.supportedModelFamilies || []) {
      assert.ok(canonicalFamilies.has(famName.toLowerCase()), `Unknown modelFamily ${famName} in ${svc.slug}`);
    }
  }

  const screenSvc = laptopServices.find((s) => s.slug === 'laptop-screen-display-replacement-macherla');
  assert.equal(screenSvc.seo.metaTitle, 'Laptop Screen & Display Replacement in Macherla');
  assert.ok(!screenSvc.seo.metaTitle.includes('| ServiceDunia'));

  const transferSvc = laptopServices.find((s) => s.slug === 'laptop-data-transfer-backup-recovery-macherla');
  assert.ok(transferSvc.description.includes('/services/data-recovery'), 'Expected Data Recovery cross-link in laptop transfer service');
});

test('expanded MacBook, Desktop, and Data Recovery catalogue uses unique slugs and SSOT metadata', () => {
  const { services } = buildLaunchCatalogPayload();
  const seenSlugs = new Set();
  for (const svc of services) {
    assert.ok(!seenSlugs.has(svc.slug), `Duplicate service slug: ${svc.slug}`);
    seenSlugs.add(svc.slug);
  }

  assert.equal(services.filter((s) => s.categorySlug === 'macbook-repair').length, 10);
  assert.equal(services.filter((s) => s.categorySlug === 'desktop-repair').length, 6);
  assert.equal(services.filter((s) => s.categorySlug === 'data-recovery').length, 5);

  const expectedLaptopBrands = [
    'huawei', 'infinix', 'avita', 'alienware', 'dynabook', 'vaio', 'redmi', 'compaq',
    'dell', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'samsung', 'lg', 'microsoft',
    'toshiba-dynabook', 'sony-vaio', 'fujitsu', 'razer', 'gigabyte', 'honor', 'xiaomi-redmi', 'realme',
  ];
  const brandSlugSet = new Set(DEFAULT_DEVICE_BRANDS.map((b) => buildBrandSlug(b.name)));
  for (const bs of expectedLaptopBrands) {
    assert.ok(brandSlugSet.has(bs), `Missing expected laptop brand: ${bs}`);
  }

  const brandBySlug = new Map(DEFAULT_DEVICE_BRANDS.map((b) => [buildBrandSlug(b.name), b]));
  const presetKeys = new Set(DEFAULT_COMMON_PROBLEM_PRESETS.map((p) => p.key));
  const canonicalFamilies = new Set(
    DEFAULT_DEVICE_BRANDS.flatMap((b) => (b.modelFamilies || []).map((mf) => mf.name.toLowerCase())),
  );

  for (const svc of services) {
    for (const bs of svc.brandSlugs || []) {
      assert.ok(brandBySlug.has(bs), `Unknown brandSlug ${bs} in ${svc.slug}`);
    }
    for (const sk of svc.symptomKeys || []) {
      assert.ok(presetKeys.has(sk), `Unknown symptomKey ${sk} in ${svc.slug}`);
    }
    for (const famName of svc.supportedModelFamilies || []) {
      assert.ok(canonicalFamilies.has(famName.toLowerCase()), `Unknown modelFamily ${famName} in ${svc.slug}`);
    }
    if (['laptop-repair', 'macbook-repair', 'desktop-repair', 'data-recovery'].includes(svc.categorySlug)) {
      assert.ok((svc.faqItems || []).length >= 3, `Expected >= 3 FAQs for ${svc.slug}`);
      const seenQuestions = new Set();
      for (const item of svc.faqItems) {
        assert.ok(item.question?.trim() && item.answer?.trim(), `Empty FAQ field on ${svc.slug}`);
        assert.ok(!seenQuestions.has(item.question), `Duplicate FAQ question on ${svc.slug}`);
        assert.ok(!/[₹]|\bRs\b|chip[- ]level|\bBGA\b/i.test(`${item.question} ${item.answer}`), `Restricted claim in FAQ on ${svc.slug}`);
        seenQuestions.add(item.question);
      }
    }
  }
});
