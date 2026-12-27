const Category = require('../models/category.model');
const Service = require('../models/service.model');
const slugify = require('slugify');
const mediaLifecycle = require('./mediaLifecycle.service');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordPublicationAudit } = require('./publication.service');
const { triggerFrontendRevalidation } = require('./revalidation.service');
const { normalizeServiceCompatibility } = require('./serviceCompatibility');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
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

  return await Service.find(filter).populate(PUBLIC_POPULATE).select('-__v');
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

  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;
  if (Array.isArray(payload.images)) payload.images = normalizeGalleryInput(payload.images);
  await normalizeServiceCompatibility(payload);

  const slug = slugify(payload.title, { lower: true, strict: true });
  const existing = await Service.findOne({ slug });
  if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 409 });

  return await Service.create({ ...payload, slug, status, createdBy: adminId });
};

const update = async (id, data, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, data, actor);

  const payload = stripLegacyFlags(data);
  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;
  if (Array.isArray(payload.images)) payload.images = normalizeGalleryInput(payload.images);
  await normalizeServiceCompatibility(payload);

  if (payload.title && payload.title !== service.title) {
    payload.slug = slugify(payload.title, { lower: true, strict: true });
    const existing = await Service.findOne({ slug: payload.slug, _id: { $ne: id } });
    if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 409 });
  }

  let previousImages = [];
  if (Array.isArray(payload.images)) {
    previousImages = [...(service.images || []), ...(service.image?.secure_url ? [service.image] : [])];
    payload.images = normalizeGalleryInput(payload.images);
    if (payload.images.length === 0) {
      service.image = undefined;
    }
  } else if (payload.image && service.image && payload.image.public_id !== service.image.public_id) {
    previousImages = [service.image];
  }
  if (payload.seo && typeof payload.seo === 'object') {
    service.seo = { ...(service.seo?.toObject ? service.seo.toObject() : service.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(service, payload);
  await service.save();
  if (previousImages.length > 0) {
    await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, service.images || (service.image ? [service.image] : []));
  }
  await service.populate(ADMIN_POPULATE);
  const catSlug = service.category?.slug;
  triggerFrontendRevalidation(['/services', ...(catSlug ? [`/services/${catSlug}`, `/services/${catSlug}/${service.slug}`] : [])]);
  return service;
};

const updateStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  const prevStatus = service.status;
  service.status = nextStatus;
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
  triggerFrontendRevalidation(['/services', ...(catSlug ? [`/services/${catSlug}`, `/services/${catSlug}/${service.slug}`] : [])]);
  return service;
};

const softDelete = async (id, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, {}, actor);

  service.isDeleted = true;
  service.deletedAt = new Date();
  const previousImages = [...(service.images || []), ...(service.image?.secure_url ? [service.image] : [])];
  const saved = await service.save();
  await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, []);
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
