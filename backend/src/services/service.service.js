const Category = require('../models/category.model');
const Service = require('../models/service.model');
const mediaLifecycle = require('./mediaLifecycle.service');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordPublicationAudit } = require('./publication.service');
const { triggerFrontendRevalidation } = require('./revalidation.service');
const { normalizeServiceCompatibility } = require('./serviceCompatibility');
const {
  applySlugUpdateToPayload,
  assertCategoryUnlockedForService,
  resolveSlugForCreate,
  syncSlugLockOnStatus,
} = require('./slug.service');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  assertPublishableContent,
  resolveCreateStatus,
  stripLegacyFlags,
} = require('./publication.guard');

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;
const PUBLIC_POPULATE = [
  { path: 'category', select: 'name slug icon status' },
  {
    path: 'supportedBrands',
    select: 'name slug deviceTypes modelFamilies parentBrandSlug aliases publicStatus',
    match: { publicStatus: CONTENT_STATUS.PUBLISHED },
  },
];
const ADMIN_POPULATE = [
  { path: 'category', select: 'name slug icon status' },
  { path: 'supportedBrands', select: 'name slug deviceTypes publicStatus' },
];

const listPublic = async (query = {}) => {
  const hasSearch = typeof query.q === 'string' && query.q.trim().length > 0;

  // Strictly PUBLISHED services belonging to a PUBLISHED parent category.
  const eligibleCategories = await Category.find({ status: CONTENT_STATUS.PUBLISHED }).select('_id');
  const eligibleIds = eligibleCategories.map((c) => String(c._id));
  if (eligibleIds.length === 0) return [];

  const filter = { status: CONTENT_STATUS.PUBLISHED, isDeleted: false };
  if (query.nav === 'true' || query.navOnly === true) {
    filter.navVisible = { $ne: false };
  }

  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) {
    const requestedCatId = query.category.trim();
    if (!eligibleIds.includes(requestedCatId)) return [];
    filter.category = requestedCatId;
  } else {
    filter.category = { $in: eligibleIds };
  }

  if (query.isPopular === 'true' || query.isPopular === true) {
    filter.isPopular = true;
  } else if (query.isPopular === 'false' || query.isPopular === false) {
    filter.isPopular = false;
  }

  if (hasSearch) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [
      { title: pattern },
      { shortDescription: pattern },
      { 'seo.keywords': pattern },
      { supportedModelFamilies: pattern },
      { symptomKeys: pattern },
    ];
  }

  const cursor = Service.find(filter).populate(PUBLIC_POPULATE).select('-__v');
  return typeof cursor?.limit === 'function' ? await cursor.limit(200) : await cursor;
};

const listAdmin = async (query = {}) => {
  const filter = { isDeleted: false };
  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) filter.category = query.category.trim();
  if (query.isPopular === 'true' || query.isPopular === true) filter.isPopular = true;
  if (query.isPopular === 'false' || query.isPopular === false) filter.isPopular = false;
  if (typeof query.status === 'string' && Object.values(CONTENT_STATUS).includes(query.status)) filter.status = query.status;
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: pattern }, { shortDescription: pattern }, { slug: pattern }, { 'seo.keywords': pattern }];
  }
  return await paginateModel(Service, {
    filter,
    query,
    populate: ADMIN_POPULATE,
    allowedSortFields: ['createdAt', 'title', 'status', 'isPopular'],
  });
};

const CANONICAL_TO_LEGACY_SLUG = {
  'laptop-keyboard-trackpad-repair-macherla': 'laptop-keyboard-trackpad-hinge-repair',
  'laptop-overheating-fan-cooling-service-macherla': 'laptop-overheating-fan-liquid-spill-service',
};

const getBySlug = async (slug) => {
  const query = { slug, status: CONTENT_STATUS.PUBLISHED, isDeleted: false };
  let service = await Service.findOne(query).populate(PUBLIC_POPULATE);
  if (!service && CANONICAL_TO_LEGACY_SLUG[slug]) {
    service = await Service.findOne({ ...query, slug: CANONICAL_TO_LEGACY_SLUG[slug] }).populate(PUBLIC_POPULATE);
  }
  if (!service || !service.category || service.category.status !== CONTENT_STATUS.PUBLISHED) {
    throw Object.assign(new Error('Service not found'), { status: 404 });
  }
  return service;
};

const getById = async (id) => {
  const service = await Service.findById(id).populate(ADMIN_POPULATE);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  return service;
};

const create = async (data, adminId, actor) => {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);
  assertPublishableContent(payload, status);

  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;
  if (Array.isArray(payload.images)) payload.images = normalizeGalleryInput(payload.images);
  await normalizeServiceCompatibility(payload);

  const slug = await resolveSlugForCreate({ sourceText: payload.title, requestedSlug: payload.slug, Model: Service, fieldName: 'title' });
  const slugLocked = status === CONTENT_STATUS.PUBLISHED;
  const service = await Service.create({ ...payload, slug, status, ...(slugLocked ? { slugLocked: true } : {}), createdBy: adminId });
  await mediaLifecycle.markMediaSaved(service.images || (service.image ? [service.image] : []));
  return service;
};

const update = async (id, data, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, data, actor);

  const payload = stripLegacyFlags(data);
  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;
  await assertCategoryUnlockedForService({ serviceDoc: service, nextCategoryId: payload.category });
  await normalizeServiceCompatibility(payload);
  await applySlugUpdateToPayload({ doc: service, payload, sourceField: 'title', Model: Service });

  let previousImages = [];
  if (Array.isArray(payload.images)) {
    previousImages = [...(service.images || []), ...(service.image?.secure_url ? [service.image] : [])];
    payload.images = normalizeGalleryInput(payload.images);
    const primary = payload.images[0];
    service.image =
      primary?.public_id && primary?.secure_url
        ? { public_id: primary.public_id, secure_url: primary.secure_url }
        : undefined;
  } else if (payload.image && service.image && payload.image.public_id !== service.image.public_id) {
    previousImages = [service.image];
  }
  if (payload.seo && typeof payload.seo === 'object') {
    service.seo = { ...(service.seo?.toObject ? service.seo.toObject() : service.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(service, payload);
  assertPublishableContent(service, service.status);
  syncSlugLockOnStatus(service, service.status, payload.status);
  await service.save();
  const savedMedia = service.images || (service.image ? [service.image] : []);
  if (previousImages.length > 0) {
    await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, savedMedia);
  } else {
    await mediaLifecycle.markMediaSaved(savedMedia);
  }
  await service.populate(ADMIN_POPULATE);
  const catSlug = service.category?.slug;
  triggerFrontendRevalidation(['/services', '/sitemap.xml', ...(catSlug ? [`/services/${catSlug}`, `/services/${catSlug}/${service.slug}`] : [])]);
  return service;
};

const updateStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertPublishableContent(service, nextStatus);
  const prevStatus = service.status;
  service.status = nextStatus;
  syncSlugLockOnStatus(service, prevStatus, nextStatus);
  await service.save();
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.SERVICE,
    entityId: service._id,
    entitySlug: service.slug,
    entityTitle: service.title,
    previousStatus: prevStatus,
    nextStatus,
    actor,
  });
  await service.populate(ADMIN_POPULATE);
  const catSlug = service.category?.slug;
  triggerFrontendRevalidation(['/services', '/sitemap.xml', ...(catSlug ? [`/services/${catSlug}`, `/services/${catSlug}/${service.slug}`] : [])]);
  return service;
};

const softDelete = async (id, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, {}, actor);

  service.isDeleted = true;
  service.deletedAt = new Date();
  const saved = await service.save();
  triggerFrontendRevalidation(['/services']);
  return saved;
};

const togglePopular = async (id, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, {}, actor);
  service.isPopular = !service.isPopular;
  return await service.save();
};

module.exports = {
  listPublic,
  listAdmin,
  get: getBySlug,
  getById,
  create,
  update,
  updateStatus,
  delete: softDelete,
  togglePopular,
};
