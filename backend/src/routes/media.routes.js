const express = require('express');
const router = express.Router();
const mediaController = require('../controllers/media.controller');
const { uploadLimiter } = require('../config/security');
const upload = require('../middlewares/upload.middleware');

router.post('/upload', uploadLimiter, upload.single('image'), upload.verifyImageUpload, mediaController.uploadImage);

module.exports = router;
