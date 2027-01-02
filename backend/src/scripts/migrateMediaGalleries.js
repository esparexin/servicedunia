require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const Service = require('../models/service.model');
const Blog = require('../models/blog.model');
const About = require('../models/about.model');
const { extractCloudinaryPublicId } = require('../services/image.service');

/**
 * Controlled, idempotent migration from legacy single-image fields (`image`, `imageAlt`)
 * to canonical `images[]` gallery entries.
 *
 * Retirement plan:
 * 1. Run `node backend/src/scripts/migrateMediaGalleries.js --dry-run` then without `--dry-run`.
 * 2. Verify all public/admin routes serve canonical `images[]` via `content.mapper.js`.
 * 3. Once verified in production, legacy `Service.image`, `Blog.image`, `Blog.imageAlt`,
 *    and `About.image` can be removed in a dedicated follow-up cleanup PR.
 */
function buildServiceImagePatch(service) {
  if (Array.isArray(service?.images) && service.images.length > 0) return null;
  const url = String(service?.image?.secure_url || '').trim();
  if (!url) return null;
  const publicId = String(service?.image?.public_id || '').trim() || extractCloudinaryPublicId(url);
  return [
    {
      ...(publicId ? { public_id: publicId } : {}),
      secure_url: url,
      alt: `${String(service.title || 'Repair service').trim()} at ServiceDunia Macherla`,
      order: 0,
    },
  ];
}

function buildBlogImagePatch(blog) {
  if (Array.isArray(blog?.images) && blog.images.length > 0) return null;
  const url = String(blog?.image || '').trim();
  if (!url) return null;
  const publicId = extractCloudinaryPublicId(url);
  return [
    {
      ...(publicId ? { public_id: publicId } : {}),
      secure_url: url,
      alt: String(blog.imageAlt || `${blog.title || 'Repair guide'} — ServiceDunia Macherla`).trim().slice(0, 180),
      order: 0,
    },
  ];
}

function buildAboutImagePatch(about) {
  if (Array.isArray(about?.images) && about.images.length > 0) return null;
  const url = String(about?.image || '').trim();
  if (!url) return null;
  const publicId = extractCloudinaryPublicId(url);
  return [
    {
      ...(publicId ? { public_id: publicId } : {}),
      secure_url: url,
      alt: 'ServiceDunia laptop and computer repair center in Macherla, Palnadu',
      order: 0,
    },
  ];
}

async function migrateCollection(Model, buildPatch, { dryRun = false } = {}) {
  const docs = await Model.find({});
  let migrated = 0;
  for (const doc of docs) {
    const patch = buildPatch(doc);
    if (!patch) continue;
    migrated += 1;
    if (!dryRun) {
      doc.images = patch;
      await doc.save();
    }
  }
  return { scanned: docs.length, migrated };
}

async function migrateMediaGalleries({ dryRun = false, connect = connectDB, disconnect = disconnectDB } = {}) {
  await connect();
  try {
    const [services, blogs, about] = await Promise.all([
      migrateCollection(Service, buildServiceImagePatch, { dryRun }),
      migrateCollection(Blog, buildBlogImagePatch, { dryRun }),
      migrateCollection(About, buildAboutImagePatch, { dryRun }),
    ]);
    return { dryRun, services, blogs, about };
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  migrateMediaGalleries({ dryRun })
    .then((summary) => {
      console.log('Media gallery migration summary:', JSON.stringify(summary));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Media gallery migration failed:', err.message);
      process.exit(1);
    });
}

module.exports = {
  buildServiceImagePatch,
  buildBlogImagePatch,
  buildAboutImagePatch,
  migrateMediaGalleries,
};
