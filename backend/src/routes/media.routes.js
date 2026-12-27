const express = require('express');
const { mediaCleanupSchema } = require('@servicedunia/contracts');
const router = express.Router();
const mediaController = require('../controllers/media.controller');
const { uploadLimiter } = require('../config/security');
const upload = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');

router.post('/upload', uploadLimiter, upload.single('image'), upload.verifyImageUpload, mediaController.uploadImage);
router.post('/cleanup', validate(mediaCleanupSchema), mediaController.cleanupOrphanedImage);

module.exports = router;
