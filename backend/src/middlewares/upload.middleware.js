const multer = require('multer');
const path = require('node:path');

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.ico']);

function hasMagicBytes(buffer, signatures) {
  return signatures.some((sig) => {
    if (buffer.length < sig.offset + sig.bytes.length) return false;
    return sig.bytes.every((byte, idx) => buffer[sig.offset + idx] === byte);
  });
}

function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (hasMagicBytes(buffer, [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }])) {
    return 'jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (hasMagicBytes(buffer, [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }])) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    hasMagicBytes(buffer, [{ offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }]) &&
    hasMagicBytes(buffer, [{ offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] }])
  ) {
    return 'webp';
  }
  // ICO: 00 00 01 00
  if (hasMagicBytes(buffer, [{ offset: 0, bytes: [0x00, 0x00, 0x01, 0x00] }])) {
    return 'ico';
  }

  return null;
}

const MIME_TO_FORMAT = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

function validateUploadedImageBuffer(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    const err = new Error('No image file uploaded');
    err.status = 400;
    throw err;
  }

  if (file.size > MAX_FILE_SIZE_BYTES || file.buffer.length > MAX_FILE_SIZE_BYTES) {
    const err = new Error('Uploaded file exceeds 5MB maximum limit');
    err.status = 413;
    throw err;
  }

  const expectedFormat = MIME_TO_FORMAT[file.mimetype];
  const detectedFormat = detectImageFormat(file.buffer);
  if (!expectedFormat || !detectedFormat || detectedFormat !== expectedFormat) {
    const err = new Error('Invalid or spoofed image content. Allowed formats: JPEG, PNG, WebP, ICO');
    err.status = 400;
    throw err;
  }

  return detectedFormat;
}

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error('Unsupported file format. Only JPEG, PNG, WebP, and ICO images are permitted');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function verifyImageUpload(req, _res, next) {
  try {
    validateUploadedImageBuffer(req.file);
    return next();
  } catch (err) {
    return next(err);
  }
}

const uploadCsv = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const okMime = ['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel'].includes(file.mimetype);
    if (!okMime && ext !== '.csv') {
      const err = new Error('Only CSV files (.csv) are permitted for catalogue imports');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

module.exports = upload;
module.exports.uploadCsv = uploadCsv;
module.exports.verifyImageUpload = verifyImageUpload;
module.exports.validateUploadedImageBuffer = validateUploadedImageBuffer;
module.exports.detectImageFormat = detectImageFormat;
module.exports.MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_BYTES;
