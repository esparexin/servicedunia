const Service = require('../models/service.model');
const slugify = require('slugify');
const imageService = require('./image.service');

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

/**
 * List Public Services (strict query-filter whitelist to prevent NoSQL operator/flag injection)
 */
const listPublic = async (query = {}) => {
  const hasSearch = typeof query.q === 'string' && query.q.trim().length > 0;
  const includeArchived = query.includeArchived === 'true' || query.includeArchived === true || hasSearch;
  const filter = { isActive: true, isDeleted: false };

  if (!includeArchived) {
    filter.isArchived = { $ne: true };
  }
  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) {
    filter.category = query.category.trim();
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

  return await Service.find(filter).populate('category', 'name slug icon').select('-__v');
};

/**
 * List Admin Services (strict query-filter whitelist)
 */
const listAdmin = async (query = {}) => {
  const filter = { isDeleted: false };
  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) {
    filter.category = query.category.trim();
  }
  if (query.isPopular === 'true' || query.isPopular === true) filter.isPopular = true;
  if (query.isPopular === 'false' || query.isPopular === false) filter.isPopular = false;
  if (query.isActive === 'true' || query.isActive === true) filter.isActive = true;
  if (query.isActive === 'false' || query.isActive === false) filter.isActive = false;

  return await Service.find(filter).populate('category', 'name slug').sort({ createdAt: -1 });
};

/**
 * Get Single Service
 */
const getBySlug = async (slug) => {
    const service = await Service.findOne({ slug, isActive: true, isDeleted: false }).populate('category', 'name slug icon');
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
    return service;
};

const getById = async (id) => {
    const service = await Service.findById(id).populate('category', 'name slug icon');
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
    return service;
};

/**
 * Create Service
 */
const create = async (data, adminId) => {
    const payload = { ...data };

    if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
    delete payload.categoryId;

    const slug = slugify(payload.title, { lower: true, strict: true });
    const existing = await Service.findOne({ slug });
    if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });

    return await Service.create({ ...payload, slug, createdBy: adminId });
};

/**
 * Update Service
 */
const update = async (id, data) => {
    const service = await Service.findById(id);
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });

    const payload = { ...data };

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
    await service.populate('category', 'name slug icon');
    return service;
};

/**
 * Delete Service (Soft Delete)
 */
const softDelete = async (id) => {
    const service = await Service.findById(id);
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });

    service.isDeleted = true;
    service.deletedAt = new Date();

    if (service.image && service.image.public_id) {
        await imageService.deleteImage(service.image.public_id);
    }

    return await service.save();
};

/**
 * Toggles
 */
const togglePopular = async (id) => {
    const service = await Service.findById(id);
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
    service.isPopular = !service.isPopular;
    return await service.save();
};

const toggleActive = async (id) => {
    const service = await Service.findById(id);
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
    service.isActive = !service.isActive;
    return await service.save();
};

module.exports = {
    listPublic,
    listAdmin,
    get: getBySlug,
    getById,
    create,
    update,
    delete: softDelete,
    togglePopular,
    toggleActive
};
