require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS } = require('../constants');
const Category = require('../models/category.model');
const Service = require('../models/service.model');
const Blog = require('../models/blog.model');
const { SERVICEDUNIA_CATEGORIES } = require('./data/serviceduniaCategoriesData');
const { REPAIR_SERVICES_SEED } = require('./data/serviceduniaRepairServicesData');
const { SUPPORT_SERVICES_SEED } = require('./data/serviceduniaSupportServicesData');
const { SERVICEDUNIA_ARCHIVE_SEED } = require('./data/serviceduniaArchiveData');

function buildLaunchCatalogPayload() {
  return {
    categories: SERVICEDUNIA_CATEGORIES.map((item) => ({
      ...item,
      status: CONTENT_STATUS.DRAFT,
    })),
    services: [...REPAIR_SERVICES_SEED, ...SUPPORT_SERVICES_SEED].map((item) => ({
      ...item,
      status: CONTENT_STATUS.DRAFT,
    })),
    blogs: SERVICEDUNIA_ARCHIVE_SEED.map((item) => ({
      ...item,
      status: CONTENT_STATUS.DRAFT,
    })),
  };
}

/**
 * Idempotent Draft-only catalogue & archive seed script.
 * Inserts missing categories/services/blogs as DRAFT and never alters existing PUBLISHED or ARCHIVED records.
 */
async function seedLaunchCatalogue({ dryRun = false } = {}) {
  const { categories, services, blogs } = buildLaunchCatalogPayload();
  const summary = {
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
      categoriesPrepared: categories.length,
      servicesPrepared: services.length,
      blogsPrepared: blogs.length,
    };
  }

  await connectDB();
  try {
    const categoryIdBySlug = new Map();

    for (const catData of categories) {
      const existing = await Category.findOne({ slug: catData.slug }).select('_id slug status');
      if (existing) {
        categoryIdBySlug.set(catData.slug, existing._id);
        summary.categoriesSkipped += 1;
        continue;
      }
      const created = await Category.create({ ...catData, status: CONTENT_STATUS.DRAFT });
      categoryIdBySlug.set(catData.slug, created._id);
      summary.categoriesCreated += 1;
    }

    for (const svcData of services) {
      const existing = await Service.findOne({ slug: svcData.slug }).select('_id slug status');
      if (existing) {
        summary.servicesSkipped += 1;
        continue;
      }
      const categoryId = categoryIdBySlug.get(svcData.categorySlug);
      if (!categoryId) {
        throw new Error(`Missing category id for slug "${svcData.categorySlug}"`);
      }
      const payload = { ...svcData, category: categoryId, status: CONTENT_STATUS.DRAFT };
      delete payload.categorySlug;
      await Service.create(payload);
      summary.servicesCreated += 1;
    }

    for (const blogData of blogs) {
      const existing = await Blog.findOne({ slug: blogData.slug }).select('_id slug status');
      if (existing) {
        summary.blogsSkipped += 1;
        continue;
      }
      await Blog.create({ ...blogData, status: CONTENT_STATUS.DRAFT });
      summary.blogsCreated += 1;
    }

    return summary;
  } finally {
    await disconnectDB();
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

module.exports = { buildLaunchCatalogPayload, seedLaunchCatalogue };
