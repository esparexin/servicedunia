const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const categoryService = require('../services/quote/quoteCategoryAdmin.service');
const productService = require('../services/quote/quoteProductAdmin.service');
const nestedService = require('../services/quote/quoteProductNested.service');

const notFound = (res, req, label = 'Resource') => sendError(res, `${label} not found`, 404, req.originalUrl);

exports.listCategories = asyncHandler(async (req, res) => {
  return sendSuccess(res, await categoryService.listAdminCategories(req.validatedQuery || req.query));
});

exports.createCategory = asyncHandler(async (req, res) => {
  return sendSuccess(res, await categoryService.createCategory(req.body, req.admin), 201);
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const item = await categoryService.updateCategory(req.params.id, req.body, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Quote category');
});

exports.updateCategoryStatus = asyncHandler(async (req, res) => {
  const item = await categoryService.updateCategoryStatus(req.params.id, req.body.status, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Quote category');
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const deleted = await categoryService.deleteCategory(req.params.id);
  return deleted ? sendSuccess(res, deleted) : notFound(res, req, 'Quote category');
});

exports.listProducts = asyncHandler(async (req, res) => {
  return sendSuccess(res, await productService.listAdminProducts(req.validatedQuery || req.query, req.admin));
});

exports.getProductById = asyncHandler(async (req, res) => {
  const item = await productService.getAdminProductById(req.params.id, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Quote product');
});

exports.createProduct = asyncHandler(async (req, res) => {
  return sendSuccess(res, await productService.createProduct(req.body, req.admin), 201);
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const item = await productService.updateProduct(req.params.id, req.body, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Quote product');
});

exports.updateProductStatus = asyncHandler(async (req, res) => {
  const item = await productService.updateProductStatus(req.params.id, req.body.status, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Quote product');
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const deleted = await productService.deleteProduct(req.params.id, req.admin);
  return deleted ? sendSuccess(res, deleted) : notFound(res, req, 'Quote product');
});

exports.createVariant = asyncHandler(async (req, res) => {
  const item = await nestedService.createVariant(req.params.productId, req.body, req.admin);
  return item ? sendSuccess(res, item, 201) : notFound(res, req, 'Quote product');
});

exports.updateVariant = asyncHandler(async (req, res) => {
  const item = await nestedService.updateVariant(req.params.productId, req.params.id, req.body, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Product variant');
});

exports.deleteVariant = asyncHandler(async (req, res) => {
  const item = await nestedService.deleteVariant(req.params.productId, req.params.id, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Product variant');
});

exports.addImage = asyncHandler(async (req, res) => {
  const item = await nestedService.addProductImage(req.params.productId, req.body, req.admin);
  return item ? sendSuccess(res, item, 201) : notFound(res, req, 'Quote product');
});

exports.updateImage = asyncHandler(async (req, res) => {
  const item = await nestedService.updateProductImage(req.params.productId, req.params.id, req.body, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Product image');
});

exports.deleteImage = asyncHandler(async (req, res) => {
  const item = await nestedService.deleteProductImage(req.params.productId, req.params.id, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Product image');
});

exports.createRelationship = asyncHandler(async (req, res) => {
  const item = await nestedService.createRelationship(req.params.productId, req.body, req.admin);
  return item ? sendSuccess(res, item, 201) : notFound(res, req, 'Quote product');
});

exports.updateRelationship = asyncHandler(async (req, res) => {
  const item = await nestedService.updateRelationship(
    req.params.productId,
    req.params.id,
    req.body,
    req.admin,
  );
  return item ? sendSuccess(res, item) : notFound(res, req, 'Product relationship');
});

exports.deleteRelationship = asyncHandler(async (req, res) => {
  const item = await nestedService.deleteRelationship(req.params.productId, req.params.id, req.admin);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Product relationship');
});
