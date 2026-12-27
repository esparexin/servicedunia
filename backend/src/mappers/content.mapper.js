const {
  aboutDtoSchema,
  blogDtoSchema,
  categoryDtoSchema,
  paginatedListSchema,
  serviceDtoSchema,
  siteSettingsDtoSchema,
} = require('@servicedunia/contracts');
const { extractCloudinaryPublicId } = require('../services/image.service');

function toPlain(value) {
  if (value === null || value === undefined) return undefined;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && typeof value.toHexString === 'function') return value.toHexString();
  if (typeof value === 'object' && typeof value.toObject === 'function') {
    return toPlain(value.toObject({ virtuals: true }));
  }
  if (Array.isArray(value)) {
    return value.map(toPlain).filter((item) => item !== undefined);
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [key, raw] of Object.entries(value)) {
      if (key === '__v' || key === 'id') continue;
      const cleaned = toPlain(raw);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return out;
  }
  return value;
}

function normalizeGalleryList(rawImages, legacyUrl, legacyPublicId, legacyAlt, fallbackAlt) {
  const list = Array.isArray(rawImages) ? rawImages.filter((item) => item && item.secure_url) : [];
  if (list.length > 0) {
    return [...list]
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .map((item, idx) => {
        const entry = {
          secure_url: String(item.secure_url).trim(),
          alt: String(item.alt || fallbackAlt).trim().slice(0, 180),
          order: idx,
        };
        const pubId = item.public_id || extractCloudinaryPublicId(entry.secure_url);
        if (pubId) entry.public_id = String(pubId).trim();
        if (typeof item.width === 'number' && item.width > 0) entry.width = Math.round(item.width);
        if (typeof item.height === 'number' && item.height > 0) entry.height = Math.round(item.height);
        return entry;
      });
  }

  const url = typeof legacyUrl === 'string' ? legacyUrl.trim() : '';
  if (!url) return undefined;
  const pubId = (typeof legacyPublicId === 'string' && legacyPublicId.trim()) || extractCloudinaryPublicId(url);
  return [
    {
      ...(pubId ? { public_id: pubId } : {}),
      secure_url: url,
      alt: String(legacyAlt || fallbackAlt).trim().slice(0, 180),
      order: 0,
    },
  ];
}

function mapCategoryDto(doc) {
  const plain = toPlain(doc) || {};
  const images = normalizeGalleryList(plain.images, undefined, undefined, undefined, `${plain.name || 'Service'} repair in Macherla`);
  return categoryDtoSchema.parse({
    ...plain,
    description: plain.description || '',
    icon: plain.icon || '',
    ...(images ? { images } : { images: undefined }),
  });
}

function mapServiceDto(doc) {
  const plain = toPlain(doc) || {};
  const fallbackAlt = `${plain.title || 'Device repair'} at ServiceDunia Macherla`;
  const images = normalizeGalleryList(
    plain.images,
    plain.image?.secure_url,
    plain.image?.public_id,
    undefined,
    fallbackAlt,
  );
  const hasValidLegacyImage = Boolean(plain.image?.secure_url && plain.image?.public_id);
  const derivedImage =
    hasValidLegacyImage
      ? plain.image
      : images?.[0]?.public_id && images?.[0]?.secure_url
        ? { public_id: images[0].public_id, secure_url: images[0].secure_url }
        : undefined;

  return serviceDtoSchema.parse({
    ...plain,
    shortDescription: plain.shortDescription || '',
    description: plain.description || '',
    price: plain.price || '',
    seoTitle: plain.seoTitle || plain.seo?.metaTitle || '',
    seoDescription: plain.seoDescription || plain.seo?.metaDescription || '',
    image: derivedImage,
    images,
  });
}

function mapBlogDto(doc) {
  const plain = toPlain(doc) || {};
  const fallbackAlt = plain.imageAlt || `${plain.title || 'Repair guide'} — ServiceDunia Macherla`;
  const images = normalizeGalleryList(plain.images, plain.image, undefined, plain.imageAlt, fallbackAlt);
  return blogDtoSchema.parse({
    ...plain,
    excerpt: plain.excerpt || '',
    image: images?.[0]?.secure_url || plain.image || '',
    imageAlt: images?.[0]?.alt || plain.imageAlt,
    images,
    seoTitle: plain.seoTitle || plain.seo?.metaTitle || '',
    seoDescription: plain.seoDescription || plain.seo?.metaDescription || '',
    author: plain.author || 'ServiceDunia Team',
  });
}

function mapAboutDto(doc) {
  if (doc === null || doc === undefined) return null;
  const plain = toPlain(doc);
  const images = normalizeGalleryList(plain.images, plain.image, undefined, undefined, 'ServiceDunia repair center in Macherla, Palnadu');
  return aboutDtoSchema.parse({
    ...plain,
    image: images?.[0]?.secure_url || plain.image,
    images,
  });
}

function mapSiteSettingsDto(doc) {
  const plain = toPlain(doc) || {};
  const heroGallery = normalizeGalleryList(plain.heroGallery, undefined, undefined, undefined, 'ServiceDunia computer and laptop repair bench in Macherla');
  const centerGallery = normalizeGalleryList(plain.centerGallery, undefined, undefined, undefined, 'ServiceDunia service center in Macherla, Palnadu');
  return siteSettingsDtoSchema.parse({
    ...plain,
    heroGallery,
    centerGallery,
  });
}

function mapPaginatedDto(result, itemSchema, itemMapper) {
  const items = (result?.items || []).map(itemMapper);
  return paginatedListSchema(itemSchema).parse({
    items,
    pagination: result?.pagination,
  });
}

module.exports = {
  toPlain,
  normalizeGalleryList,
  mapCategoryDto,
  mapServiceDto,
  mapBlogDto,
  mapAboutDto,
  mapSiteSettingsDto,
  mapPaginatedDto,
};
