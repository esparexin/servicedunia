const { QUOTE_PRODUCT_IMAGE_LIMITS } = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const QuoteProduct = require('../../models/quoteProduct.model');
const mediaLifecycle = require('../mediaLifecycle.service');
const { assertCanUpdateContent } = require('../publication.guard');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { assertCanMutateProductPricing, pickDefinedOptional, unsetNullishFields } = require('./quoteDtoHelpers');
const { hydrateProductDetail } = require('./quoteProductAdmin.service');

const VARIANT_OPTIONAL_IDENTIFIERS = ['mpn', 'barcode', 'gtin'];

async function saveAndRevalidateProduct(product, actor = null) {
  await product.save();
  if (product.status === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation(['/quote', '/sitemap.xml', `/quote/${product.slug}`]);
  }
  return hydrateProductDetail(product.toObject(), actor);
}

async function loadEditableProduct(productId, actor) {
  const product = await QuoteProduct.findById(productId);
  if (!product) return null;
  assertCanUpdateContent(product, {}, actor);
  return product;
}

async function createVariant(productId, body, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  assertCanMutateProductPricing(body, null, actor);
  const payload = { ...body, ...pickDefinedOptional(body, VARIANT_OPTIONAL_IDENTIFIERS) };
  for (const field of VARIANT_OPTIONAL_IDENTIFIERS) {
    if (payload[field] === null || payload[field] === '') delete payload[field];
  }
  product.variants.push(payload);
  return saveAndRevalidateProduct(product, actor);
}

async function updateVariant(productId, variantId, body, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const variant = product.variants.id(variantId);
  if (!variant) return null;
  assertCanMutateProductPricing(body, variant, actor);
  const patch = { ...body };
  unsetNullishFields(variant, patch, VARIANT_OPTIONAL_IDENTIFIERS);
  Object.assign(variant, patch);
  return saveAndRevalidateProduct(product, actor);
}

async function deleteVariant(productId, variantId, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const variant = product.variants.id(variantId);
  if (!variant) return null;
  variant.deleteOne();
  return saveAndRevalidateProduct(product, actor);
}

async function addProductImage(productId, body, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  if (product.images.length >= QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT) {
    throw Object.assign(
      new Error(`Product cannot exceed ${QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`),
      { status: 400 },
    );
  }
  const isFirst = product.images.length === 0;
  if (body.isPrimary) {
    product.images.forEach((img) => {
      img.isPrimary = false;
    });
  }
  product.images.push({ ...body, isPrimary: Boolean(body.isPrimary) || isFirst });
  await product.save();
  await mediaLifecycle.markMediaSaved(product.images);
  if (product.status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/sitemap.xml', `/quote/${product.slug}`]);
  return hydrateProductDetail(product.toObject(), actor);
}

async function updateProductImage(productId, imageId, body, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const img = product.images.id(imageId);
  if (!img) return null;
  const previous = img.toObject();
  if (body.isPrimary) {
    product.images.forEach((item) => {
      item.isPrimary = false;
    });
  }
  Object.assign(img, body);
  const result = await saveAndRevalidateProduct(product, actor);
  await mediaLifecycle.cleanupStaleGalleryAssets([previous], product.images || []);
  return result;
}

async function deleteProductImage(productId, imageId, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const img = product.images.id(imageId);
  if (!img) return null;
  if (
    product.status === 'PUBLISHED' &&
    QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED > 0 &&
    product.images.length <= QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED
  ) {
    throw Object.assign(
      new Error(`Published product must retain at least ${QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} image`),
      { status: 400 },
    );
  }
  const wasPrimary = img.isPrimary;
  const removed = [img.toObject()];
  img.deleteOne();
  if (wasPrimary && product.images.length > 0) product.images[0].isPrimary = true;
  await product.save();
  await mediaLifecycle.cleanupStaleGalleryAssets(removed, product.images);
  if (product.status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/sitemap.xml', `/quote/${product.slug}`]);
  return hydrateProductDetail(product.toObject(), actor);
}

async function createRelationship(productId, body, actor) {
  if (String(productId) === String(body.targetProductId)) {
    throw Object.assign(new Error('Product cannot reference itself'), { status: 400 });
  }
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const targetExists = await QuoteProduct.exists({ _id: body.targetProductId });
  if (!targetExists) throw Object.assign(new Error('Target product not found'), { status: 404 });
  product.relationships.push(body);
  return saveAndRevalidateProduct(product, actor);
}

async function updateRelationship(productId, relationshipId, body, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const rel = product.relationships.id(relationshipId);
  if (!rel) return null;
  Object.assign(rel, body);
  return saveAndRevalidateProduct(product, actor);
}

async function deleteRelationship(productId, relationshipId, actor) {
  const product = await loadEditableProduct(productId, actor);
  if (!product) return null;
  const rel = product.relationships.id(relationshipId);
  if (!rel) return null;
  rel.deleteOne();
  return saveAndRevalidateProduct(product, actor);
}

module.exports = {
  addProductImage,
  createRelationship,
  createVariant,
  deleteProductImage,
  deleteRelationship,
  deleteVariant,
  updateProductImage,
  updateRelationship,
  updateVariant,
};
