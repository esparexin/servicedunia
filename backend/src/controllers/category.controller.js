const categoryService = require('../services/category.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

/**
 * List Categories
 */
exports.getCategories = asyncHandler(async (req, res) => {
    // If req.admin exists, it's an admin request
    const isAdmin = !!req.admin;
    const categories = await categoryService.list(isAdmin);
    return sendSuccess(res, categories);
});

/**
 * Get Category
 */
exports.getCategoryBySlug = asyncHandler(async (req, res) => {
    const isAdmin = !!req.admin;
    const category = await categoryService.get(req.params.slug, isAdmin);
    return sendSuccess(res, category);
});

/**
 * Create Category
 */
exports.createCategory = asyncHandler(async (req, res) => {
    const category = await categoryService.create(req.body);
    return sendSuccess(res, category, 201);
});

/**
 * Update Category
 */
exports.updateCategory = asyncHandler(async (req, res) => {
    const category = await categoryService.update(req.params.id, req.body);
    return sendSuccess(res, category);
});

/**
 * Delete Category
 */
exports.deleteCategory = asyncHandler(async (req, res) => {
    await categoryService.delete(req.params.id);
    return sendSuccess(res, { message: 'Category deleted' });
});
