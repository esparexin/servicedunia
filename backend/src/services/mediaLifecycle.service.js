const About = require('../models/about.model');
const Blog = require('../models/blog.model');
const Category = require('../models/category.model');
const Service = require('../models/service.model');
const Setting = require('../models/setting.model');
const { ROLES } = require('../constants');
const imageService = require('./image.service');

function extractPublicIds(items = []) {
  return Array.from(
    new Set(
      (Array.isArray(items) ? items : [])
        .map((item) => {
          if (typeof item === 'string') return imageService.extractCloudinaryPublicId(item) || item.trim();
          return (
            (typeof item?.public_id === 'string' ? item.public_id.trim() : '') ||
            imageService.extractCloudinaryPublicId(item?.secure_url) ||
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

async function isPublicIdReferenced(publicId) {
  const checks = [];
  const urlPattern = new RegExp(`/${publicId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.[a-z0-9]+)?(?:\\?|$)`, 'i');

  if (typeof Service.exists === 'function') {
    checks.push(Service.exists({ $or: [{ 'images.public_id': publicId }, { 'image.public_id': publicId }] }));
  }
  if (typeof Category.exists === 'function') {
    checks.push(Category.exists({ 'images.public_id': publicId }));
  }
  if (typeof Blog.exists === 'function') {
    checks.push(Blog.exists({ $or: [{ 'images.public_id': publicId }, { image: urlPattern }] }));
  }
  if (typeof About.exists === 'function') {
    checks.push(About.exists({ $or: [{ 'images.public_id': publicId }, { image: urlPattern }] }));
  }
  if (typeof Setting.exists === 'function') {
    checks.push(Setting.exists({ $or: [{ 'heroGallery.public_id': publicId }, { 'centerGallery.public_id': publicId }] }));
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

/** Delete removed Cloudinary assets only after DB persistence succeeds and zero references remain. */
async function cleanupStaleGalleryAssets(previousItems = [], nextItems = []) {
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
  const unreferenced = await filterUnreferencedPublicIds([cleanId]);
  if (unreferenced.length === 0) {
    return { deleted: false, reason: 'referenced' };
  }
  await imageService.deleteImage(cleanId);
  return { deleted: true };
}

module.exports = {
  extractPublicIds,
  collectRemovedPublicIds,
  filterUnreferencedPublicIds,
  cleanupStaleGalleryAssets,
  deleteOrphanedMedia,
};
