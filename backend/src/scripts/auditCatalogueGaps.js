require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS } = require('../constants');
const Category = require('../models/category.model');
const Service = require('../models/service.model');
const DeviceBrand = require('../models/deviceBrand.model');
const {
  DEFAULT_COMMON_PROBLEM_PRESETS,
  DEFAULT_DEVICE_BRANDS,
  buildBrandSlug,
} = require('../services/deskConfigDefaults');
const { buildLaunchCatalogPayload } = require('./seedLaunchCatalogue');

const APPROVED_CATEGORY_SLUGS = ['laptop-repair', 'desktop-repair', 'macbook-repair', 'data-recovery'];

function buildCatalogueCoverageMatrix() {
  const { services } = buildLaunchCatalogPayload();
  const approvedServices = services.filter((s) => APPROVED_CATEGORY_SLUGS.includes(s.categorySlug));
  const brandBySlug = new Map(DEFAULT_DEVICE_BRANDS.map((b) => [buildBrandSlug(b.name), b]));
  const presetKeys = new Set(DEFAULT_COMMON_PROBLEM_PRESETS.map((p) => p.key));
  const totalModelFamilies = DEFAULT_DEVICE_BRANDS.reduce((sum, b) => sum + (b.modelFamilies?.length || 0), 0);

  let mappedCombinations = 0;
  const invalidMappings = [];
  for (const svc of approvedServices) {
    const brandSlugs = svc.brandSlugs || [];
    if (brandSlugs.length === 0) invalidMappings.push({ slug: svc.slug, reason: 'missing brandSlugs' });
    if (!svc.symptomKeys || svc.symptomKeys.length === 0) invalidMappings.push({ slug: svc.slug, reason: 'missing symptomKeys' });
    for (const bs of brandSlugs) {
      if (!brandBySlug.has(bs)) invalidMappings.push({ slug: svc.slug, reason: `unknown brandSlug: ${bs}` });
      else mappedCombinations += 1;
    }
    for (const sk of svc.symptomKeys || []) {
      if (!presetKeys.has(sk)) invalidMappings.push({ slug: svc.slug, reason: `unknown symptomKey: ${sk}` });
    }
  }

  const intentionallyUnsupported = [
    { rule: 'Apple x Windows Laptop services', reason: 'Apple MacBooks are scoped to macbook-repair rather than generic laptop-repair.' },
    { rule: 'Non-gaming brands x Gaming GPU Thermal service', reason: 'Dedicated GPU/VRM cooling applies only to gaming/workstation brands.' },
    { rule: 'Non-touch brands x Touchscreen Digitizer service', reason: 'Touchscreen digitizer service applies only to touch/2-in-1 supported brands.' },
    { rule: 'Soldered LPDDR/T2/M-series families x RAM/SSD upgrade', reason: 'Soldered memory/storage cannot be upgraded and is verified before quoting.' },
    { rule: 'Storage-only brands x Laptop/Desktop hardware repair', reason: 'WD, Seagate, SanDisk, Kingston, Crucial apply to data-recovery only.' },
  ];

  const verifiedCoveragePercent =
    approvedServices.length > 0 && invalidMappings.length === 0 ? 100 : 0;

  return {
    totalBrands: DEFAULT_DEVICE_BRANDS.length,
    totalLaptopMacbookBrands: DEFAULT_DEVICE_BRANDS.filter((b) =>
      b.deviceTypes.includes('LAPTOP') || b.deviceTypes.includes('MACBOOK'),
    ).length,
    totalModelFamilies,
    totalApprovedServices: approvedServices.length,
    totalSeedServices: services.length,
    totalSymptomPresets: DEFAULT_COMMON_PROBLEM_PRESETS.length,
    applicableBrandServiceCombinations: mappedCombinations,
    missingOrInvalidMappings: invalidMappings,
    intentionallyUnsupported,
    verifiedCoveragePercent,
  };
}

function buildExpectedByCategory() {
  const { services } = buildLaunchCatalogPayload();
  const map = new Map(APPROVED_CATEGORY_SLUGS.map((slug) => [slug, []]));
  for (const svc of services) {
    if (map.has(svc.categorySlug)) map.get(svc.categorySlug).push(svc);
  }
  return map;
}

function summarizeCategoryAudit({ categories = [], services = [], brands = [] }) {
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const svcBySlug = new Map(services.map((s) => [s.slug, s]));
  const brandBySlug = new Map(brands.map((b) => [b.slug, b]));
  const expectedByCategory = buildExpectedByCategory();
  const report = { categories: {}, draftBrands: [], pendingMappingUpdates: [] };

  report.draftBrands = brands
    .filter((b) => b.publicStatus !== CONTENT_STATUS.PUBLISHED)
    .map((b) => ({ slug: b.slug, name: b.name, publicStatus: b.publicStatus }));

  for (const catSlug of APPROVED_CATEGORY_SLUGS) {
    const catDoc = catBySlug.get(catSlug);
    const expected = expectedByCategory.get(catSlug) || [];
    const entry = {
      categoryPresent: Boolean(catDoc),
      categoryStatus: catDoc?.status || 'MISSING',
      categoryNavVisible: catDoc ? catDoc.navVisible !== false : false,
      expectedCount: expected.length,
      publishedVisibleCount: 0,
      missingSlugs: [],
      unpublishedSlugs: [],
      navHiddenSlugs: [],
      missingMappings: [],
    };

    for (const exp of expected) {
      const doc = svcBySlug.get(exp.slug) || (exp.legacySlug ? svcBySlug.get(exp.legacySlug) : undefined);
      if (!doc) {
        entry.missingSlugs.push(exp.slug);
        continue;
      }
      if (exp.legacySlug && doc.slug === exp.legacySlug) {
        entry.legacySlugMatches = entry.legacySlugMatches || [];
        entry.legacySlugMatches.push({ legacySlug: exp.legacySlug, canonicalSlug: exp.slug });
      }
      if (doc.status !== CONTENT_STATUS.PUBLISHED) {
        entry.unpublishedSlugs.push({ slug: exp.slug, status: doc.status || 'DRAFT' });
      } else if (doc.navVisible === false) {
        entry.navHiddenSlugs.push(exp.slug);
      } else if (catDoc?.status === CONTENT_STATUS.PUBLISHED) {
        entry.publishedVisibleCount += 1;
      }

      const gaps = {};
      if ((!doc.deviceTypes || doc.deviceTypes.length === 0) && exp.deviceTypes?.length) gaps.deviceTypes = exp.deviceTypes;
      if ((!doc.supportedBrands || doc.supportedBrands.length === 0) && exp.brandSlugs?.length) {
        const ids = exp.brandSlugs.map((s) => brandBySlug.get(s)?._id).filter(Boolean);
        if (ids.length > 0) gaps.supportedBrands = ids;
      }
      if ((!doc.supportedModelFamilies || doc.supportedModelFamilies.length === 0) && exp.supportedModelFamilies?.length) {
        gaps.supportedModelFamilies = exp.supportedModelFamilies;
      }
      if ((!doc.symptomKeys || doc.symptomKeys.length === 0) && exp.symptomKeys?.length) gaps.symptomKeys = exp.symptomKeys;

      if (Object.keys(gaps).length > 0) {
        entry.missingMappings.push({ slug: exp.slug, missingFields: Object.keys(gaps) });
        report.pendingMappingUpdates.push({ id: doc._id, slug: exp.slug, patch: gaps });
      }
    }
    report.categories[catSlug] = entry;
  }
  return report;
}

async function auditCatalogueGaps({ applyMissingMappings = false } = {}) {
  await connectDB();
  try {
    const [categories, services, brands] = await Promise.all([
      Category.find().select('name slug status navVisible').lean(),
      Service.find({ isDeleted: false }).select('slug title status navVisible deviceTypes supportedBrands supportedModelFamilies symptomKeys').lean(),
      DeviceBrand.find().select('_id name slug publicStatus').lean(),
    ]);
    const report = summarizeCategoryAudit({ categories, services, brands });
    let appliedMappings = 0;

    if (applyMissingMappings) {
      for (const item of report.pendingMappingUpdates) {
        await Service.findByIdAndUpdate(item.id, { $set: item.patch });
        appliedMappings += 1;
      }
    }
    return { dryRun: !applyMissingMappings, appliedMappings, ...report };
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply-missing-mappings');
  auditCatalogueGaps({ applyMissingMappings: apply })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Catalogue audit failed:', err.message);
      process.exit(1);
    });
}

module.exports = {
  APPROVED_CATEGORY_SLUGS,
  buildCatalogueCoverageMatrix,
  summarizeCategoryAudit,
  auditCatalogueGaps,
};
