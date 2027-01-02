const {
  MEDIA_LIMITS,
  aboutDtoSchema,
  adminUserDtoSchema,
  blogDtoSchema,
  categoryDtoSchema,
  deviceModelDtoSchema,
  paginatedListSchema,
  publicationAuditLogDtoSchema,
  resolveEffectivePermissions,
  serviceDtoSchema,
  siteSettingsDtoSchema,
} = require('@servicedunia/contracts');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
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

function normalizeGalleryList(rawImages, legacyUrl, legacyPublicId, legacyAlt, fallbackAlt, maxItems = MEDIA_LIMITS.MAX_GALLERY_IMAGES) {
  const normalized = normalizeGalleryInput(rawImages, maxItems, {
    fallbackAlt,
    resolvePublicId: extractCloudinaryPublicId,
  });
  if (normalized.length > 0) return normalized;

  const url = typeof legacyUrl === 'string' ? legacyUrl.trim() : '';
  if (!url) return undefined;
  const pubId = (typeof legacyPublicId === 'string' && legacyPublicId.trim()) || extractCloudinaryPublicId(url);
  return [
    {
      ...(pubId ? { public_id: pubId } : {}),
      secure_url: url,
      alt: String(legacyAlt || fallbackAlt).trim().slice(0, MEDIA_LIMITS.ALT_MAX),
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
  const heroGallery = normalizeGalleryList(
    plain.heroGallery,
    undefined,
    undefined,
    undefined,
    'ServiceDunia computer and laptop repair bench in Macherla',
    MEDIA_LIMITS.MAX_HERO_IMAGES,
  );
  const centerGallery = normalizeGalleryList(plain.centerGallery, undefined, undefined, undefined, 'ServiceDunia service center in Macherla, Palnadu');
  return siteSettingsDtoSchema.parse({
    ...plain,
    heroGallery,
    centerGallery,
  });
}

function mapAdminUserDto(doc) {
  const plain = toPlain(doc) || {};
  const appRoles = Array.isArray(plain.appRoles)
    ? plain.appRoles
        .filter((entry) => entry && entry.app && entry.role)
        .map((entry) => ({ app: entry.app, role: entry.role }))
    : [];
  const effectivePermissions = resolveEffectivePermissions({
    role: plain.role,
    isActive: plain.isActive !== false,
    appRoles,
  });
  return adminUserDtoSchema.parse({
    ...(plain._id ? { _id: plain._id } : {}),
    ...(doc?.id && typeof doc.id === 'string' ? { id: doc.id } : {}),
    email: plain.email,
    role: plain.role,
    appRoles,
    effectivePermissions,
    ...(plain.isActive !== undefined ? { isActive: plain.isActive } : {}),
    ...(plain.createdAt ? { createdAt: plain.createdAt } : {}),
    ...(plain.updatedAt ? { updatedAt: plain.updatedAt } : {}),
  });
}

function mapPublicationAuditLogDto(doc) {
  const plain = toPlain(doc) || {};
  return publicationAuditLogDtoSchema.parse({
    _id: String(plain._id),
    entityType: plain.entityType,
    entityId: String(plain.entityId),
    ...(plain.entitySlug ? { entitySlug: plain.entitySlug } : {}),
    ...(plain.entityTitle ? { entityTitle: plain.entityTitle } : {}),
    previousStatus: plain.previousStatus,
    nextStatus: plain.nextStatus,
    mode: plain.mode || 'SINGLE',
    ...(plain.actorEmail ? { actorEmail: plain.actorEmail } : {}),
    createdAt: plain.createdAt || new Date().toISOString(),
  });
}

function mapDeviceModelDto(doc) {
  const plain = toPlain(doc) || {};
  return deviceModelDtoSchema.parse(plain);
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
  mapAdminUserDto,
  mapPublicationAuditLogDto,
  mapCategoryDto,
  mapServiceDto,
  mapBlogDto,
  mapAboutDto,
  mapSiteSettingsDto,
  mapDeviceModelDto,
  mapPaginatedDto,
};
