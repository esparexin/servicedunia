require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS, ROLES } = require('../constants');
const Admin = require('../models/admin.model');
const Category = require('../models/category.model');
const Service = require('../models/service.model');
const Blog = require('../models/blog.model');
const DeviceBrand = require('../models/deviceBrand.model');
const DeviceModel = require('../models/deviceModel.model');
const Setting = require('../models/setting.model');
const { DEFAULT_SERVICE_AREAS } = require('../services/setting.service');
const { mapSeedBrandsForInsert } = require('../services/deskConfigDefaults');
const { VERIFIED_DEVICE_MODELS_SEED } = require('./data/serviceduniaVerifiedModelsData');
const { SERVICEDUNIA_CATEGORIES } = require('./data/serviceduniaCategoriesData');
const { LAPTOP_SERVICES_SEED } = require('./data/serviceduniaLaptopExtraServicesData');
const { MACBOOK_SERVICES_SEED } = require('./data/serviceduniaMacbookServicesData');
const { DESKTOP_SERVICES_SEED, DATA_RECOVERY_SERVICES_SEED } = require('./data/serviceduniaDesktopDataRecoveryData');
const { REPAIR_SERVICES_SEED } = require('./data/serviceduniaRepairServicesData');
const { SUPPORT_SERVICES_SEED } = require('./data/serviceduniaSupportServicesData');
const { CCTV_SERVICES_SEED } = require('./data/serviceduniaCctvServicesData');
const { CCTV_SERVICES_PART2_SEED } = require('./data/serviceduniaCctvServicesPart2Data');
const { SERVICEDUNIA_ARCHIVE_SEED } = require('./data/serviceduniaArchiveData');
const { SERVICEDUNIA_ARCHIVE_CORE_PART2_SEED } = require('./data/serviceduniaArchiveCorePart2Data');
const { SERVICEDUNIA_ARCHIVE_EXTRA_SEED } = require('./data/serviceduniaArchiveExtraData');
const { SERVICEDUNIA_ARCHIVE_EXTRA_PART2_SEED } = require('./data/serviceduniaArchiveExtraPart2Data');
const { SERVICEDUNIA_ARCHIVE_HARDWARE_SEED } = require('./data/serviceduniaArchiveHardwareData');
const { SERVICEDUNIA_ARCHIVE_MACDESKTOP_SEED } = require('./data/serviceduniaArchiveMacDesktopData');
const { SERVICEDUNIA_ARCHIVE_DATA_BRAND_SEED } = require('./data/serviceduniaArchiveDataBrandData');
const { SERVICEDUNIA_ARCHIVE_REGIONAL_CASES_SEED } = require('./data/serviceduniaArchiveRegionalCasesData');
const { SERVICEDUNIA_ARCHIVE_SEO_GUIDES_PART1 } = require('./data/serviceduniaArchiveSeoGuidesData');
const { SERVICEDUNIA_ARCHIVE_SEO_GUIDES_PART2 } = require('./data/serviceduniaArchiveSeoGuidesPart2Data');
const { CCTV_GUIDES_PART1_SEED } = require('./data/serviceduniaCctvGuidesPart1Data');
const { CCTV_GUIDES_PART2_SEED } = require('./data/serviceduniaCctvGuidesPart2Data');
const { SERVICEDUNIA_ARCHIVE_PHASE4_PART1_SEED } = require('./data/serviceduniaArchivePhase4Part1Data');
const { SERVICEDUNIA_ARCHIVE_PHASE4_PART2_SEED } = require('./data/serviceduniaArchivePhase4Part2Data');

function buildLaunchCatalogPayload() {
  return {
    categories: SERVICEDUNIA_CATEGORIES.map((item) => ({
      ...item,
      status: CONTENT_STATUS.DRAFT,
    })),
    services: [
      ...LAPTOP_SERVICES_SEED,
      ...MACBOOK_SERVICES_SEED,
      ...DESKTOP_SERVICES_SEED,
      ...DATA_RECOVERY_SERVICES_SEED,
      ...REPAIR_SERVICES_SEED,
      ...SUPPORT_SERVICES_SEED,
      ...CCTV_SERVICES_SEED,
      ...CCTV_SERVICES_PART2_SEED,
    ].map((item) => ({
      ...item,
      status: CONTENT_STATUS.DRAFT,
    })),
    blogs: [
      ...SERVICEDUNIA_ARCHIVE_SEED,
      ...SERVICEDUNIA_ARCHIVE_CORE_PART2_SEED,
      ...SERVICEDUNIA_ARCHIVE_EXTRA_SEED,
      ...SERVICEDUNIA_ARCHIVE_EXTRA_PART2_SEED,
      ...SERVICEDUNIA_ARCHIVE_HARDWARE_SEED,
      ...SERVICEDUNIA_ARCHIVE_MACDESKTOP_SEED,
      ...SERVICEDUNIA_ARCHIVE_DATA_BRAND_SEED,
      ...SERVICEDUNIA_ARCHIVE_REGIONAL_CASES_SEED,
      ...SERVICEDUNIA_ARCHIVE_SEO_GUIDES_PART1,
      ...SERVICEDUNIA_ARCHIVE_SEO_GUIDES_PART2,
      ...CCTV_GUIDES_PART1_SEED,
      ...CCTV_GUIDES_PART2_SEED,
      ...SERVICEDUNIA_ARCHIVE_PHASE4_PART1_SEED,
      ...SERVICEDUNIA_ARCHIVE_PHASE4_PART2_SEED,
    ].map((item) => ({
      ...item,
      status: CONTENT_STATUS.DRAFT,
    })),
  };
}

async function ensureInitialSuperAdmin({ adminModel = Admin, env = process.env } = {}) {
  const email = (env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = env.ADMIN_PASSWORD || '';
  if (!email || !password) return false;

  const existing = await adminModel.findOne({ email }).select('_id');
  if (existing) return false;

  if (password.length < 15 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must be 15+ characters and <= 72 UTF-8 bytes when bootstrapping Super Admin');
  }

  await adminModel.create({ email, password, role: ROLES.SUPER_ADMIN });
  return true;
}

/**
 * Idempotent Draft-only catalogue & archive seed script.
 * Inserts missing categories/services/blogs as DRAFT and never deletes or alters existing records.
 */
async function seedLaunchCatalogue({
  dryRun = false,
  env = process.env,
  models = { Admin, Category, Service, Blog, DeviceBrand, DeviceModel, Setting },
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  const { categories, services, blogs } = buildLaunchCatalogPayload();
  const defaultBrands = mapSeedBrandsForInsert();
  const summary = {
    adminBootstrapped: false,
    settingsInitialized: false,
    brandsCreated: 0,
    brandsSkipped: 0,
    modelsCreated: 0,
    modelsSkipped: 0,
    categoriesCreated: 0,
    categoriesSkipped: 0,
    servicesCreated: 0,
    servicesSkipped: 0,
    blogsCreated: 0,
    blogsSkipped: 0,
    dryRun,
  };

  if (dryRun) {
    return {
      ...summary,
      brandsPrepared: defaultBrands.length,
      modelsPrepared: VERIFIED_DEVICE_MODELS_SEED.length,
      serviceAreasPrepared: DEFAULT_SERVICE_AREAS.length,
      categoriesPrepared: categories.length,
      servicesPrepared: services.length,
      blogsPrepared: blogs.length,
    };
  }

  await connect();
  try {
    summary.adminBootstrapped = await ensureInitialSuperAdmin({
      adminModel: models.Admin,
      env,
    });
    if (models.Setting) {
      const existingSetting = await models.Setting.findOne();
      if (!existingSetting) {
        await models.Setting.create({ serviceAreas: DEFAULT_SERVICE_AREAS });
        summary.settingsInitialized = true;
      }
    }
    const brandIdBySlug = new Map();
    if (models.DeviceBrand) {
      for (const brandData of defaultBrands) {
        const existingBrand = await models.DeviceBrand.findOne({ slug: brandData.slug }).select('_id');
        if (existingBrand) {
          brandIdBySlug.set(brandData.slug, existingBrand._id);
          summary.brandsSkipped += 1;
          continue;
        }
        const createdBrand = await models.DeviceBrand.create({ ...brandData, publicStatus: CONTENT_STATUS.DRAFT });
        brandIdBySlug.set(brandData.slug, createdBrand._id);
        summary.brandsCreated += 1;
      }
    }
    if (models.DeviceModel) {
      for (const modelData of VERIFIED_DEVICE_MODELS_SEED) {
        const brandId = brandIdBySlug.get(modelData.brandSlug);
        if (!brandId) continue;
        const existingModel = await models.DeviceModel.findOne({ brand: brandId, slug: modelData.slug }).select('_id');
        if (existingModel) {
          summary.modelsSkipped += 1;
          continue;
        }
        const payload = { ...modelData, brand: brandId, status: CONTENT_STATUS.DRAFT };
        delete payload.brandSlug;
        await models.DeviceModel.create(payload);
        summary.modelsCreated += 1;
      }
    }
    const categoryIdBySlug = new Map();

    for (const catData of categories) {
      const existing = await models.Category.findOne({ slug: catData.slug }).select('_id slug status');
      if (existing) {
        categoryIdBySlug.set(catData.slug, existing._id);
        summary.categoriesSkipped += 1;
        continue;
      }
      const created = await models.Category.create({ ...catData, status: CONTENT_STATUS.DRAFT });
      categoryIdBySlug.set(catData.slug, created._id);
      summary.categoriesCreated += 1;
    }

    for (const svcData of services) {
      const existing =
        (await models.Service.findOne({ slug: svcData.slug }).select('_id slug status')) ||
        (svcData.legacySlug
          ? await models.Service.findOne({ slug: svcData.legacySlug }).select('_id slug status')
          : null);
      if (existing) {
        summary.servicesSkipped += 1;
        continue;
      }
      const categoryId = categoryIdBySlug.get(svcData.categorySlug);
      if (!categoryId) {
        throw new Error(`Missing category id for slug "${svcData.categorySlug}"`);
      }
      const supportedBrands = Array.isArray(svcData.brandSlugs)
        ? svcData.brandSlugs.map((slug) => brandIdBySlug.get(slug)).filter(Boolean)
        : [];
      const payload = { ...svcData, category: categoryId, supportedBrands, status: CONTENT_STATUS.DRAFT };
      delete payload.categorySlug;
      delete payload.brandSlugs;
      delete payload.legacySlug;
      await models.Service.create(payload);
      summary.servicesCreated += 1;
    }

    for (const blogData of blogs) {
      const existing = await models.Blog.findOne({ slug: blogData.slug }).select('_id slug status');
      if (existing) {
        summary.blogsSkipped += 1;
        continue;
      }
      await models.Blog.create({ ...blogData, status: CONTENT_STATUS.DRAFT });
      summary.blogsCreated += 1;
    }

    return summary;
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  seedLaunchCatalogue({ dryRun })
    .then((result) => {
      console.log('Launch catalogue seed summary:', JSON.stringify(result));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Launch catalogue seed failed:', err);
      process.exit(1);
    });
}

module.exports = { buildLaunchCatalogPayload, ensureInitialSuperAdmin, seedLaunchCatalogue };
