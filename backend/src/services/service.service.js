const Category = require('../models/category.model');
const Service = require('../models/service.model');
const slugify = require('slugify');
const imageService = require('./image.service');
const { CONTENT_STATUS } = require('../constants');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  resolveCreateStatus,
  stripLegacyFlags,
} = require('./publication.guard');

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

const listPublic = async (query = {}) => {
  const hasSearch = typeof query.q === 'string' && query.q.trim().length > 0;

  // Strictly PUBLISHED services belonging to a PUBLISHED parent category.
  const eligibleCategories = await Category.find({ status: CONTENT_STATUS.PUBLISHED }).select('_id');
  const eligibleIds = eligibleCategories.map((c) => String(c._id));
  if (eligibleIds.length === 0) return [];

  const filter = { status: CONTENT_STATUS.PUBLISHED, isDeleted: false };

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
    const escaped = query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(escaped, 'i');
    filter.$or = [{ title: pattern }, { shortDescription: pattern }];
  }

  return await Service.find(filter).populate('category', 'name slug icon status').select('-__v');
};

const listAdmin = async (query = {}) => {
  const filter = { isDeleted: false };
  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) {
    filter.category = query.category.trim();
  }
  if (query.isPopular === 'true' || query.isPopular === true) filter.isPopular = true;
  if (query.isPopular === 'false' || query.isPopular === false) filter.isPopular = false;
  if (typeof query.status === 'string' && Object.values(CONTENT_STATUS).includes(query.status)) {
    filter.status = query.status;
  }

  return await Service.find(filter).populate('category', 'name slug status').sort({ createdAt: -1 });
};

const getBySlug = async (slug) => {
  const service = await Service.findOne({
    slug,
    status: CONTENT_STATUS.PUBLISHED,
    isDeleted: false,
  }).populate('category', 'name slug icon status');
  if (!service || !service.category || service.category.status !== CONTENT_STATUS.PUBLISHED) {
    throw Object.assign(new Error('Service not found'), { status: 404 });
  }
  return service;
};

const getById = async (id) => {
  const service = await Service.findById(id).populate('category', 'name slug icon status');
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  return service;
};

const create = async (data, adminId, actor) => {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);

  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;

  const slug = slugify(payload.title, { lower: true, strict: true });
  const existing = await Service.findOne({ slug });
  if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });

  return await Service.create({ ...payload, slug, status, createdBy: adminId });
};

const update = async (id, data, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, data, actor);

  const payload = stripLegacyFlags(data);
  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;

  if (payload.title && payload.title !== service.title) {
    payload.slug = slugify(payload.title, { lower: true, strict: true });
    const existing = await Service.findOne({ slug: payload.slug, _id: { $ne: id } });
    if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });
  }

  if (payload.image && service.image && payload.image.public_id !== service.image.public_id) {
    await imageService.deleteImage(service.image.public_id);
  }
  if (payload.seo && typeof payload.seo === 'object') {
    service.seo = { ...(service.seo?.toObject ? service.seo.toObject() : service.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(service, payload);
  await service.save();
  await service.populate('category', 'name slug icon status');
  return service;
};

const updateStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  service.status = nextStatus;
  await service.save();
  await service.populate('category', 'name slug icon status');
  return service;
};

const softDelete = async (id, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, {}, actor);

  service.isDeleted = true;
  service.deletedAt = new Date();
  if (service.image && service.image.public_id) {
    await imageService.deleteImage(service.image.public_id);
  }
  return await service.save();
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
