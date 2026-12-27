const { categoryDtoSchema } = require('@servicedunia/contracts');
const categoryService = require('../services/category.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapCategoryDto, mapPaginatedDto } = require('../mappers/content.mapper');

exports.getCategories = asyncHandler(async (req, res) => {
  const isAdmin = !!req.admin;
  if (isAdmin) {
    const result = await categoryService.listAdminPaginated(req.query);
    return sendSuccess(res, mapPaginatedDto(result, categoryDtoSchema, mapCategoryDto));
  }
  const navOnly = req.query.nav === 'true';
  const categories = await categoryService.list(false, { navOnly });
  return sendSuccess(res, categories.map(mapCategoryDto));
});

exports.getCategoryBySlug = asyncHandler(async (req, res) => {
  const isAdmin = !!req.admin;
  const category = await categoryService.get(req.params.slug, isAdmin);
  return sendSuccess(res, mapCategoryDto(category));
});

exports.createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.create(req.body, req.admin);
  return sendSuccess(res, mapCategoryDto(category), 201);
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.update(req.params.id, req.body, req.admin);
  return sendSuccess(res, mapCategoryDto(category));
});

exports.updateCategoryStatus = asyncHandler(async (req, res) => {
  const category = await categoryService.updateStatus(req.params.id, req.body.status, req.admin);
  return sendSuccess(res, mapCategoryDto(category));
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.delete(req.params.id, req.admin);
  return sendSuccess(res, { message: 'Category deleted' });
});
