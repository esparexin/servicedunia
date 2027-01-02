require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS } = require('../constants');
const Blog = require('../models/blog.model');
const Category = require('../models/category.model');
const DeviceBrand = require('../models/deviceBrand.model');
const PublicationAuditLog = require('../models/publicationAuditLog.model');
const QuoteCategory = require('../models/quoteCategory.model');
const QuoteProduct = require('../models/quoteProduct.model');
const Service = require('../models/service.model');

const TARGETS = [
  { name: 'Category', Model: Category, statusField: 'status', entityType: 'CATEGORY' },
  { name: 'Service', Model: Service, statusField: 'status', entityType: 'SERVICE' },
  { name: 'Blog', Model: Blog, statusField: 'status', entityType: 'BLOG' },
  { name: 'DeviceBrand', Model: DeviceBrand, statusField: 'publicStatus', entityType: 'BRAND' },
  { name: 'QuoteCategory', Model: QuoteCategory, statusField: 'status', entityType: 'QUOTE_CATEGORY' },
  { name: 'QuoteProduct', Model: QuoteProduct, statusField: 'status', entityType: 'QUOTE_PRODUCT' },
];

/**
 * Idempotent slugLocked backfill for all currently or previously PUBLISHED records.
 * Never alters status, slugs, categories, or content; defaults to dry-run.
 */
async function backfillSlugLocks({
  apply = false,
  confirmApply = false,
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  if (apply && !confirmApply) {
    throw new Error('Refusing slugLocked backfill write without --confirm-apply');
  }
  await connect();
  try {
    const priorPublishedIds = await PublicationAuditLog.distinct('entityId', {
      nextStatus: CONTENT_STATUS.PUBLISHED,
    });
    const summary = { dryRun: !apply, collections: {} };

    for (const { name, Model, statusField } of TARGETS) {
      const filter = {
        slugLocked: { $ne: true },
        $or: [
          { [statusField]: CONTENT_STATUS.PUBLISHED },
          ...(priorPublishedIds.length > 0 ? [{ _id: { $in: priorPublishedIds } }] : []),
        ],
      };
      const docs = await Model.find(filter).select(`_id slug ${statusField} slugLocked`).lean();
      let modifiedCount = 0;
      if (apply && docs.length > 0) {
        const res = await Model.updateMany(
          { _id: { $in: docs.map((d) => d._id) }, slugLocked: { $ne: true } },
          { $set: { slugLocked: true } },
        );
        modifiedCount = res.modifiedCount || 0;
      }
      summary.collections[name] = {
        pendingCount: docs.length,
        modifiedCount,
        sampleSlugs: docs.slice(0, 10).map((d) => d.slug),
      };
    }

    return summary;
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const confirmApply = process.argv.includes('--confirm-apply');
  backfillSlugLocks({ apply, confirmApply })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Slug-lock backfill failed:', err.message);
      process.exit(1);
    });
}

module.exports = { backfillSlugLocks };
