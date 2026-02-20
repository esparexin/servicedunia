const Service = require('../models/service.model');
const slugify = require('slugify');
const imageService = require('./image.service');

/**
 * List Public Services
 */
const listPublic = async (query = {}) => {
    const filter = { isActive: true, isDeleted: false, ...query };
    if (filter.isPopular === 'true') filter.isPopular = true;
    if (filter.isPopular === 'false') filter.isPopular = false;

    return await Service.find(filter).populate('category', 'name slug icon').select('-__v');
};

/**
 * List Admin Services
 */
const listAdmin = async (query = {}) => {
    return await Service.find({ isDeleted: false, ...query }).populate('category', 'name slug').sort({ createdAt: -1 });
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
    const slug = slugify(data.title, { lower: true, strict: true });
    const existing = await Service.findOne({ slug });
    if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });

    return await Service.create({ ...data, slug, createdBy: adminId });
};

/**
 * Update Service
 */
const update = async (id, data) => {
    const service = await Service.findById(id);
    if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });

    if (data.title && data.title !== service.title) {
        data.slug = slugify(data.title, { lower: true, strict: true });
        const existing = await Service.findOne({ slug: data.slug, _id: { $ne: id } });
        if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });
    }

    if (data.image && service.image && data.image.public_id !== service.image.public_id) {
        await imageService.deleteImage(service.image.public_id);
    }

    return await Service.findByIdAndUpdate(id, data, { new: true, runValidators: true });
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
