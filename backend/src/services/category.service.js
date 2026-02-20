const Category = require('../models/category.model');
const slugify = require('slugify');

/**
 * List Categories
 */
const list = async (isAdmin = false) => {
    const filter = isAdmin ? {} : { isActive: true };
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
    if (data.name) {
        data.slug = slugify(data.name, { lower: true, strict: true });
    }
    const category = await Category.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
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
