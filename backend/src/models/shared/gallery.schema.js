const mongoose = require('mongoose');
const { MEDIA_LIMITS } = require('../../constants');

const galleryImageSchema = new mongoose.Schema(
  {
    public_id: { type: String, trim: true, maxlength: 240 },
    secure_url: { type: String, required: true, trim: true, maxlength: 500 },
    alt: { type: String, required: true, trim: true, maxlength: MEDIA_LIMITS.ALT_MAX },
    order: { type: Number, default: 0, min: 0, max: 100 },
    width: { type: Number, min: 1, max: 10000 },
    height: { type: Number, min: 1, max: 10000 },
  },
  { _id: false },
);

function normalizeGalleryInput(
  images = [],
  maxItems = MEDIA_LIMITS.MAX_GALLERY_IMAGES,
  { fallbackAlt = 'ServiceDunia repair service photo', resolvePublicId } = {},
) {
  if (!Array.isArray(images)) return [];
  return [...images]
    .filter((item) => item && typeof item.secure_url === 'string' && item.secure_url.trim())
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
    .slice(0, maxItems)
    .map((item, idx) => {
      const secureUrl = String(item.secure_url).trim();
      const normalized = {
        secure_url: secureUrl,
        alt: String(item.alt || fallbackAlt).trim().slice(0, MEDIA_LIMITS.ALT_MAX),
        order: idx,
      };
      const rawPubId = typeof item.public_id === 'string' ? item.public_id.trim() : '';
      const pubId = rawPubId || (typeof resolvePublicId === 'function' ? resolvePublicId(secureUrl) : '');
      if (pubId) normalized.public_id = String(pubId).trim();
      if (typeof item.width === 'number' && Number.isFinite(item.width) && item.width > 0) {
        normalized.width = Math.round(item.width);
      }
      if (typeof item.height === 'number' && Number.isFinite(item.height) && item.height > 0) {
        normalized.height = Math.round(item.height);
      }
      return normalized;
    });
}

module.exports = {
  galleryImageSchema,
  normalizeGalleryInput,
};
