const mongoose = require('mongoose');
const About = require('../models/about.model');
const Blog = require('../models/blog.model');
const Category = require('../models/category.model');
const Storefront = require('../models/storefront.model');
const PendingMedia = require('../models/pendingMedia.model');
const QuoteCategory = require('../models/quoteCategory.model');
const QuoteProduct = require('../models/quoteProduct.model');
const Service = require('../models/service.model');
const Setting = require('../models/setting.model');
const { PERMISSIONS, ROLES, hasPermission } = require('@servicedunia/contracts');
const imageService = require('./image.service');

const DEFAULT_ABANDONED_AGE_MS = 2 * 60 * 60 * 1000;

function canQueryPendingStore(methodName) {
  const fn = PendingMedia?.[methodName];
  if (typeof fn !== 'function') return false;
  return mongoose.connection?.readyState === 1 || Object.prototype.hasOwnProperty.call(PendingMedia, methodName);
}

function extractPublicIds(items = []) {
  return Array.from(
    new Set(
      (Array.isArray(items) ? items : [])
        .map((item) => {
          if (typeof item === 'string') return imageService.extractCloudinaryPublicId(item) || item.trim();
          return (
            (typeof item?.public_id === 'string' ? item.public_id.trim() : '') ||
            imageService.extractCloudinaryPublicId(item?.secure_url || item?.url) ||
            ''
          );
        })
        .filter(Boolean),
    ),
  );
}

function collectRemovedPublicIds(previousItems = [], nextItems = []) {
  const nextSet = new Set(extractPublicIds(nextItems));
  return extractPublicIds(previousItems).filter((id) => !nextSet.has(id));
}

function isModelQueryable(Model) {
  return (
    typeof Model?.exists === 'function' &&
    (mongoose.connection?.readyState === 1 || Object.prototype.hasOwnProperty.call(Model, 'exists'))
  );
}

async function isPublicIdReferenced(publicId) {
  const checks = [];
  const urlPattern = new RegExp(`/${publicId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.[a-z0-9]+)?(?:\\?|$)`, 'i');
  if (isModelQueryable(Service)) {
    checks.push(Service.exists({ $or: [{ 'images.public_id': publicId }, { 'image.public_id': publicId }] }));
  }
  if (isModelQueryable(Category)) checks.push(Category.exists({ 'images.public_id': publicId }));
  if (isModelQueryable(Blog)) {
    checks.push(Blog.exists({ $or: [{ 'images.public_id': publicId }, { image: urlPattern }] }));
  }
  if (isModelQueryable(About)) {
    checks.push(About.exists({ $or: [{ 'images.public_id': publicId }, { image: urlPattern }] }));
  }
  if (isModelQueryable(Setting)) {
    checks.push(Setting.exists({ $or: [{ 'heroGallery.public_id': publicId }, { 'centerGallery.public_id': publicId }] }));
  }
  if (isModelQueryable(QuoteProduct)) {
    checks.push(QuoteProduct.exists({ $or: [{ 'images.public_id': publicId }, { 'images.url': urlPattern }] }));
  }
  if (isModelQueryable(QuoteCategory)) {
    checks.push(QuoteCategory.exists({ imageUrl: urlPattern }));
  }
  if (isModelQueryable(Storefront)) {
    checks.push(Storefront.exists({ $or: ['live', 'draft'].flatMap(key =>
      ['desktop', 'mobile'].map(slot => ({ [key + '.tiles.' + slot + '.public_id']: publicId }))) }));
  }
  const hits = await Promise.all(checks);
  return hits.some(Boolean);
}

async function filterUnreferencedPublicIds(publicIds = []) {
  const unique = Array.from(new Set((publicIds || []).map((id) => String(id || '').trim()).filter(Boolean)));
  if (unique.length === 0) return [];
  const flags = await Promise.all(unique.map((id) => isPublicIdReferenced(id)));
  return unique.filter((_, idx) => !flags[idx]);
}

async function registerPendingUpload({ public_id, target, actor, asset } = {}) {
  const cleanId = String(public_id || '').trim();
  if (!cleanId || !canQueryPendingStore('updateOne')) return;
  const uploadedBy = actor?._id ? String(actor._id) : undefined;
  await PendingMedia.updateOne(
    { public_id: cleanId },
    {
      $setOnInsert: {
        public_id: cleanId,
        target: String(target || 'services'),
        ...(asset && { secure_url: asset.url, width: asset.width, height: asset.height }),
        uploadedBy,
        uploadedByRole: actor?.role || undefined,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
}

async function removePendingRecords(publicIds = []) {
  const ids = Array.from(new Set((publicIds || []).map((id) => String(id || '').trim()).filter(Boolean)));
  if (ids.length === 0 || !canQueryPendingStore('deleteMany')) return;
  await PendingMedia.deleteMany({ public_id: { $in: ids } });
}

/** Promote saved CMS gallery assets out of pending orphan tracking after DB write succeeds. */
async function markMediaSaved(items = []) {
  await removePendingRecords(extractPublicIds(items));
}

/** Delete removed Cloudinary assets only after DB persistence succeeds and zero references remain. */
async function cleanupStaleGalleryAssets(previousItems = [], nextItems = []) {
  await markMediaSaved(nextItems);
  const removed = collectRemovedPublicIds(previousItems, nextItems);
  if (removed.length === 0) return [];
  const unreferenced = await filterUnreferencedPublicIds(removed);
  if (unreferenced.length === 0) return [];
  return await imageService.deleteImages(unreferenced);
}

async function deleteOrphanedMedia(publicId, actor) {
  const cleanId = String(publicId || '').trim();
  if (!cleanId.startsWith('servicedunia/')) {
    throw Object.assign(new Error('Invalid media identifier'), { status: 400 });
  }
  const isOwnerOnly = cleanId.startsWith('servicedunia/hero/') || cleanId.startsWith('servicedunia/locations/');
  if (isOwnerOnly && actor?.role !== ROLES.SUPER_ADMIN) {
    throw Object.assign(new Error('Only Super Admin may remove hero or center gallery assets'), { status: 403 });
  }
  const isQuoteAsset = cleanId.startsWith('servicedunia/quote-');
  const requiredPerm = isQuoteAsset ? PERMISSIONS.QUOTE_MEDIA_WRITE : PERMISSIONS.CMS_MEDIA_WRITE;
  if (!isOwnerOnly && !hasPermission(actor, requiredPerm)) {
    throw Object.assign(new Error('Not authorized to remove media assets for this application'), { status: 403 });
  }
  if (canQueryPendingStore('findOne')) {
    const pending = await PendingMedia.findOne({ public_id: cleanId });
    const actorId = actor?._id ? String(actor._id) : '';
    if (pending?.uploadedBy && actor?.role !== ROLES.SUPER_ADMIN && String(pending.uploadedBy) !== actorId) {
      throw Object.assign(new Error('Only the uploader or Super Admin may discard this pending upload'), { status: 403 });
    }
  }
  const unreferenced = await filterUnreferencedPublicIds([cleanId]);
  if (unreferenced.length === 0) {
    await removePendingRecords([cleanId]);
    return { deleted: false, reason: 'referenced' };
  }
  const destroyed = await imageService.deleteImage(cleanId);
  if (!destroyed) return { deleted: false, reason: 'provider_error' };
  await removePendingRecords([cleanId]);
  return { deleted: true };
}

/** Safely sweep abandoned unsaved uploads past the concurrency grace window without touching referenced media. */
async function cleanupAbandonedPendingMedia({ olderThanMs = DEFAULT_ABANDONED_AGE_MS, limit = 25 } = {}) {
  if (!canQueryPendingStore('find')) return { deletedCount: 0, skippedCount: 0 };
  const cutoff = new Date(Date.now() - Math.max(0, Number(olderThanMs) || 0));
  const candidates = await PendingMedia.find({ createdAt: { $lte: cutoff } }).sort({ createdAt: 1 }).limit(limit);
  const candidateIds = extractPublicIds(candidates);
  if (candidateIds.length === 0) return { deletedCount: 0, skippedCount: 0 };

  const unreferenced = await filterUnreferencedPublicIds(candidateIds);
  const unreferencedSet = new Set(unreferenced);
  const referencedIds = candidateIds.filter((id) => !unreferencedSet.has(id));
  await removePendingRecords(referencedIds);

  if (unreferenced.length === 0) return { deletedCount: 0, skippedCount: referencedIds.length };
  const results = await imageService.deleteImages(unreferenced);
  const deletedIds = unreferenced.filter((_, idx) => results[idx]?.status === 'fulfilled' && results[idx]?.value === true);
  await removePendingRecords(deletedIds);
  return { deletedCount: deletedIds.length, skippedCount: referencedIds.length };
}

module.exports = {
  extractPublicIds,
  collectRemovedPublicIds,
  filterUnreferencedPublicIds,
  registerPendingUpload,
  markMediaSaved,
  cleanupStaleGalleryAssets,
  deleteOrphanedMedia,
  cleanupAbandonedPendingMedia,
};
