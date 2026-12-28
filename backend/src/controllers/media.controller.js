const mongoose = require('mongoose');
const { MEDIA_TARGETS, ROLES, mediaUploadResultSchema } = require('@servicedunia/contracts');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const imageService = require('../services/image.service');
const mediaLifecycle = require('../services/mediaLifecycle.service');

const SUPER_ADMIN_ONLY_TARGETS = new Set([MEDIA_TARGETS.HERO, MEDIA_TARGETS.LOCATIONS]);
const SWEEP_INTERVAL_MS = 15 * 60 * 1000;
let lastSweepAt = 0;

exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw Object.assign(new Error('No image file uploaded'), { status: 400 });
  const target = String(req.body?.target || req.query?.target || MEDIA_TARGETS.SERVICES).trim().toLowerCase();
  if (SUPER_ADMIN_ONLY_TARGETS.has(target) && req.admin?.role !== ROLES.SUPER_ADMIN) {
    throw Object.assign(new Error('Only Super Admin may upload hero or center gallery images'), { status: 403 });
  }
  const filenameHint = String(req.body?.filename || req.query?.filename || req.file.originalname || '').trim();
  const folder = imageService.resolveMediaFolder(target);
  const result = await imageService.uploadFromBuffer(req.file.buffer, folder, { filenameHint });
  const payload = mediaUploadResultSchema.parse({
    url: result.secure_url,
    public_id: result.public_id,
    ...(typeof result.width === 'number' && result.width > 0 ? { width: Math.round(result.width) } : {}),
    ...(typeof result.height === 'number' && result.height > 0 ? { height: Math.round(result.height) } : {}),
  });
  await mediaLifecycle.registerPendingUpload({ public_id: payload.public_id, target, actor: req.admin });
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
