const express = require('express');
const { mediaCleanupSchema } = require('@servicedunia/contracts');
const router = express.Router();
const mediaController = require('../controllers/media.controller');
const { PERMISSIONS } = require('../constants');
const { requirePermission } = require('../middlewares/auth.middleware');
const { uploadLimiter } = require('../config/security');
const upload = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');

router.post(
  '/upload',
  requirePermission(PERMISSIONS.CMS_MEDIA_WRITE, PERMISSIONS.QUOTE_MEDIA_WRITE),
  uploadLimiter,
  upload.single('image'),
  upload.verifyImageUpload,
  mediaController.uploadImage,
);
router.post(
  '/cleanup',
  requirePermission(PERMISSIONS.CMS_MEDIA_WRITE, PERMISSIONS.QUOTE_MEDIA_WRITE),
  validate(mediaCleanupSchema),
  mediaController.cleanupOrphanedImage,
);

module.exports = router;
