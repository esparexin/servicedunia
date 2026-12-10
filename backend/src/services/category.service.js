const Category = require('../models/category.model');
const slugify = require('slugify');

/**
 * List Categories
 */
const list = async (isAdmin = false) => {
    const filter = isAdmin ? {} : { isActive: true, isArchived: { $ne: true } };
    return await Category.find(filter).sort({ name: 1 });
};

/**
 * Get Category
 */
const get = async (slug, isAdmin = false) => {
    const filter = isAdmin ? { slug } : { slug, isActive: true };
    const category = await Category.findOne(filter);
    if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
    return category;
};

/**
 * Create Category
 */
const create = async (data) => {
    const slug = slugify(data.name, { lower: true, strict: true });
    const existing = await Category.findOne({ slug });
    if (existing) throw Object.assign(new Error('Category already exists'), { status: 400 });
    return await Category.create({ ...data, slug });
};

/**
 * Update Category
 */
const update = async (id, data) => {
    const category = await Category.findById(id);
    if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });

    const payload = { ...data };

    if (payload.name) {
        payload.slug = slugify(payload.name, { lower: true, strict: true });
    }

    if (payload.seo && typeof payload.seo === 'object') {
        category.seo = { ...(category.seo?.toObject ? category.seo.toObject() : category.seo || {}), ...payload.seo };
        delete payload.seo;
    }

    Object.assign(category, payload);
    await category.save();
    return category;
};

/**
 * Delete Category
 */
const deleteCategory = async (id) => {
    const category = await Category.findByIdAndDelete(id);
    if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
    return category;
};

module.exports = {
    list,
    get,
    create,
    update,
    delete: deleteCategory
};
