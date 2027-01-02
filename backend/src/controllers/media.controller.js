const mongoose = require('mongoose');
const { MEDIA_TARGETS, PERMISSIONS, ROLES, hasPermission, mediaUploadResultSchema } = require('@servicedunia/contracts');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const imageService = require('../services/image.service');
const mediaLifecycle = require('../services/mediaLifecycle.service');

const SUPER_ADMIN_ONLY_TARGETS = new Set([MEDIA_TARGETS.HERO, MEDIA_TARGETS.LOCATIONS]);
const CMS_MEDIA_TARGETS = new Set([MEDIA_TARGETS.SERVICES, MEDIA_TARGETS.CATEGORIES, MEDIA_TARGETS.ABOUT, MEDIA_TARGETS.BLOGS]);
const QUOTE_MEDIA_TARGETS = new Set([MEDIA_TARGETS.STOREFRONT, MEDIA_TARGETS.QUOTE_CATEGORIES, MEDIA_TARGETS.QUOTE_PRODUCTS]);
const SWEEP_INTERVAL_MS = 15 * 60 * 1000;
let lastSweepAt = 0;

function assertCanUploadTarget(target, actor) {
  if (SUPER_ADMIN_ONLY_TARGETS.has(target)) {
    if (actor?.role !== ROLES.SUPER_ADMIN) {
      throw Object.assign(new Error('Only Super Admin may upload hero or center gallery images'), { status: 403 });
    }
    return;
  }
  if (CMS_MEDIA_TARGETS.has(target)) {
    if (!hasPermission(actor, PERMISSIONS.CMS_MEDIA_WRITE)) {
      throw Object.assign(new Error('Not authorized to upload website CMS media'), { status: 403 });
    }
    return;
  }
  if (QUOTE_MEDIA_TARGETS.has(target)) {
    if (!hasPermission(actor, PERMISSIONS.QUOTE_MEDIA_WRITE)) {
      throw Object.assign(new Error('Not authorized to upload Smart Quote media'), { status: 403 });
    }
    return;
  }
  throw Object.assign(new Error('Unsupported media upload target'), { status: 400 });
}

exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw Object.assign(new Error('No image file uploaded'), { status: 400 });
  const target = String(req.body?.target || req.query?.target || MEDIA_TARGETS.SERVICES).trim().toLowerCase();
  assertCanUploadTarget(target, req.admin);
  const filenameHint = String(req.body?.filename || req.query?.filename || req.file.originalname || '').trim();
  const folder = imageService.resolveMediaFolder(target);
  const result = await imageService.uploadFromBuffer(req.file.buffer, folder, { filenameHint });
  const payload = mediaUploadResultSchema.parse({
    url: result.secure_url,
    public_id: result.public_id,
    ...(typeof result.width === 'number' && result.width > 0 ? { width: Math.round(result.width) } : {}),
    ...(typeof result.height === 'number' && result.height > 0 ? { height: Math.round(result.height) } : {}),
  });
  await mediaLifecycle.registerPendingUpload({ public_id: payload.public_id, target, actor: req.admin, asset: target === MEDIA_TARGETS.STOREFRONT ? payload : undefined });
  if (mongoose.connection?.readyState === 1 && Date.now() - lastSweepAt >= SWEEP_INTERVAL_MS) {
    lastSweepAt = Date.now();
    void mediaLifecycle.cleanupAbandonedPendingMedia().catch(() => {});
  }
  return sendSuccess(res, payload);
});

exports.cleanupOrphanedImage = asyncHandler(async (req, res) => {
  const result = await mediaLifecycle.deleteOrphanedMedia(req.body.public_id, req.admin);
  return sendSuccess(res, result);
});
