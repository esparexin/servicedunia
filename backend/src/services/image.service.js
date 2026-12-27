const cloudinary = require('cloudinary').v2;
const slugify = require('slugify');
const { MEDIA_TARGETS } = require('../constants');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const TARGET_FOLDERS = {
  [MEDIA_TARGETS.HERO]: 'servicedunia/hero',
  [MEDIA_TARGETS.SERVICES]: 'servicedunia/services',
  [MEDIA_TARGETS.CATEGORIES]: 'servicedunia/categories',
  [MEDIA_TARGETS.ABOUT]: 'servicedunia/about',
  [MEDIA_TARGETS.BLOGS]: 'servicedunia/blogs',
  [MEDIA_TARGETS.LOCATIONS]: 'servicedunia/locations',
};

function resolveMediaFolder(target) {
  return TARGET_FOLDERS[target] || 'servicedunia/media';
}

function sanitizeFilenameHint(hint = '') {
  const clean = slugify(String(hint || '').replace(/\.[^.]+$/, ''), { lower: true, strict: true }).slice(0, 60);
  return clean || 'servicedunia-repair';
}

function extractCloudinaryPublicId(url = '') {
  const match = String(url || '').match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-z0-9]+(?:\?.*)?$/i);
  return match ? match[1] : undefined;
}

/** Upload an image buffer to Cloudinary with an SEO-friendly filename hint and dimensions. */
const uploadFromBuffer = (buffer, folder = 'servicedunia', { filenameHint } = {}) => {
  const options = { folder };
  if (filenameHint) {
    options.public_id = `${sanitizeFilenameHint(filenameHint)}-${Date.now().toString(36)}`;
    options.unique_filename = false;
    options.overwrite = false;
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (error, result) => {
        if (error) {
          console.error('[ImageUpload] Cloudinary upload failed:', error?.message || 'unknown error');
          const upstreamErr = new Error('Image upload provider is temporarily unavailable. Please try again.');
          upstreamErr.status = 502;
          return reject(upstreamErr);
        }
        return resolve(result);
      })
      .end(buffer);
  });
};

const deleteImage = async (publicId) => {
  if (!publicId) return false;
  try {
    await cloudinary.uploader.destroy(publicId);
    return true;
  } catch (error) {
    console.error('Cloudinary Delete Error:', error);
    return false;
  }
};

const deleteImages = async (publicIds = []) => {
  const unique = Array.from(new Set((publicIds || []).map((id) => String(id || '').trim()).filter(Boolean)));
  if (unique.length === 0) return [];
  return await Promise.allSettled(unique.map((id) => deleteImage(id)));
};

const cleanupRemovedAssets = async (previousImages = [], nextImages = []) => {
  const nextIds = new Set(
    (Array.isArray(nextImages) ? nextImages : [])
      .map((item) => (typeof item?.public_id === 'string' ? item.public_id.trim() : ''))
      .filter(Boolean),
  );
  const removed = (Array.isArray(previousImages) ? previousImages : [])
    .map((item) => (typeof item?.public_id === 'string' ? item.public_id.trim() : extractCloudinaryPublicId(item?.secure_url)))
    .filter((id) => id && !nextIds.has(id));
  return await deleteImages(removed);
};

module.exports = {
  resolveMediaFolder,
  sanitizeFilenameHint,
  extractCloudinaryPublicId,
  uploadFromBuffer,
  deleteImage,
  deleteImages,
  cleanupRemovedAssets,
};
