const express = require('express');
const {
  adminQuoteCategoryCreateSchema, adminQuoteCategoryUpdateSchema,
  adminQuoteImageCreateSchema, adminQuoteImageUpdateSchema,
  adminQuoteProductCreateSchema, adminQuoteProductUpdateSchema,
  adminQuoteRelationshipCreateSchema, adminQuoteRelationshipUpdateSchema,
  adminQuoteVariantCreateSchema, adminQuoteVariantUpdateSchema,
  categoryAttributeAssignSchema, categoryTemplateAssignSchema,
  formTemplateCreateSchema, formTemplateDuplicateSchema, formTemplateUpdateSchema,
  masterAttributeCreateSchema, masterAttributeUpdateSchema,
  masterModelCreateSchema, masterModelUpdateSchema,
  masterUnitCreateSchema, masterUnitUpdateSchema,
  productFormQuerySchema, quoteCategoryListQuerySchema,
  quoteCompatibilityRuleCreateSchema, quoteCompatibilityRuleUpdateSchema,
  quoteExportProductsQuerySchema, quoteProductListQuerySchema, quoteRuleListQuerySchema,
  storeSaveSchema, storeStatusSchema, storeDraftSchema, updatePublicationStatusSchema,
} = require('@servicedunia/contracts');
const router = express.Router();
const catalogueCtrl = require('../controllers/quoteCatalogueAdmin.controller');
const masterCtrl = require('../controllers/quoteMasterData.controller');
const importCtrl = require('../controllers/quoteImportExport.controller');
const rulesCtrl = require('../controllers/quoteCompatibilityRules.controller');
const { PERMISSIONS, ROLES } = require('../constants');
const { authorize, requirePermission } = require('../middlewares/auth.middleware');
const { sensitiveOpLimiter, uploadLimiter } = require('../config/security');
const { uploadCsv } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');

const P = PERMISSIONS;
const store = require('../controllers/storefront.controller');
router.get('/storefront', requirePermission(P.STOREFRONT_READ), store.list);
router.get('/storefront/options', requirePermission(P.STOREFRONT_READ), store.options);
router.post('/storefront/preview', requirePermission(P.STOREFRONT_READ), validate(storeDraftSchema), store.preview);
router.post('/storefront', requirePermission(P.STOREFRONT_WRITE), validate(storeSaveSchema), store.save);
router.patch('/storefront', authorize(ROLES.SUPER_ADMIN), requirePermission(P.STOREFRONT_PUBLISH), validate(storeStatusSchema), store.transition);

router.get('/categories', requirePermission(P.QUOTE_CATEGORIES_READ), validate(quoteCategoryListQuerySchema, 'query'), catalogueCtrl.listCategories);
router.post('/categories', requirePermission(P.QUOTE_CATEGORIES_WRITE), validate(adminQuoteCategoryCreateSchema), catalogueCtrl.createCategory);
router.put('/categories/:id', requirePermission(P.QUOTE_CATEGORIES_WRITE), validate(adminQuoteCategoryUpdateSchema), catalogueCtrl.updateCategory);
router.patch('/categories/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), catalogueCtrl.updateCategoryStatus);
router.delete('/categories/:id', authorize(ROLES.SUPER_ADMIN), catalogueCtrl.deleteCategory);

router.get('/products', requirePermission(P.QUOTE_PRODUCTS_READ), validate(quoteProductListQuerySchema, 'query'), catalogueCtrl.listProducts);
router.get('/products/:id', requirePermission(P.QUOTE_PRODUCTS_READ), catalogueCtrl.getProductById);
router.post('/products', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteProductCreateSchema), catalogueCtrl.createProduct);
router.put('/products/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteProductUpdateSchema), catalogueCtrl.updateProduct);
router.patch('/products/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), catalogueCtrl.updateProductStatus);
router.delete('/products/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), catalogueCtrl.deleteProduct);

router.post('/products/:productId/variants', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteVariantCreateSchema), catalogueCtrl.createVariant);
router.put('/products/:productId/variants/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteVariantUpdateSchema), catalogueCtrl.updateVariant);
router.delete('/products/:productId/variants/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), catalogueCtrl.deleteVariant);

router.post('/products/:productId/images', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteImageCreateSchema), catalogueCtrl.addImage);
router.patch('/products/:productId/images/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteImageUpdateSchema), catalogueCtrl.updateImage);
router.delete('/products/:productId/images/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), catalogueCtrl.deleteImage);

router.post('/products/:productId/relationships', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteRelationshipCreateSchema), catalogueCtrl.createRelationship);
router.patch('/products/:productId/relationships/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), validate(adminQuoteRelationshipUpdateSchema), catalogueCtrl.updateRelationship);
router.delete('/products/:productId/relationships/:id', requirePermission(P.QUOTE_PRODUCTS_WRITE), catalogueCtrl.deleteRelationship);

// Master Data & Form Templates (Read allowed for Quote roles; ALL mutations strictly SUPER_ADMIN initially)
router.get('/master-data/units', requirePermission(P.QUOTE_MASTER_DATA_READ), masterCtrl.listUnits);
router.post('/master-data/units', authorize(ROLES.SUPER_ADMIN), validate(masterUnitCreateSchema), masterCtrl.createUnit);
router.put('/master-data/units/:id', authorize(ROLES.SUPER_ADMIN), validate(masterUnitUpdateSchema), masterCtrl.updateUnit);
router.delete('/master-data/units/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteUnit);

router.get('/master-data/models', requirePermission(P.QUOTE_MASTER_DATA_READ), masterCtrl.listModels);
router.post('/master-data/models', authorize(ROLES.SUPER_ADMIN), validate(masterModelCreateSchema), masterCtrl.createModel);
router.put('/master-data/models/:id', authorize(ROLES.SUPER_ADMIN), validate(masterModelUpdateSchema), masterCtrl.updateModel);
router.delete('/master-data/models/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteModel);

router.get('/master-data/attributes', requirePermission(P.QUOTE_MASTER_DATA_READ), masterCtrl.listAttributes);
router.post('/master-data/attributes', authorize(ROLES.SUPER_ADMIN), validate(masterAttributeCreateSchema), masterCtrl.createAttribute);
router.put('/master-data/attributes/:id', authorize(ROLES.SUPER_ADMIN), validate(masterAttributeUpdateSchema), masterCtrl.updateAttribute);
router.delete('/master-data/attributes/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteAttribute);

router.get('/master-data/categories/:categoryId/attributes', requirePermission(P.QUOTE_MASTER_DATA_READ), masterCtrl.listCategoryAttributes);
router.put('/master-data/categories/:categoryId/attributes', authorize(ROLES.SUPER_ADMIN), validate(categoryAttributeAssignSchema), masterCtrl.assignCategoryAttributes);

router.get('/master-data/templates', requirePermission(P.QUOTE_MASTER_DATA_READ), masterCtrl.listTemplates);
router.get('/master-data/templates/:id', requirePermission(P.QUOTE_MASTER_DATA_READ), masterCtrl.getTemplateById);
router.post('/master-data/templates', authorize(ROLES.SUPER_ADMIN), validate(formTemplateCreateSchema), masterCtrl.createTemplate);
router.put('/master-data/templates/:id', authorize(ROLES.SUPER_ADMIN), validate(formTemplateUpdateSchema), masterCtrl.updateTemplate);
router.post('/master-data/templates/:id/duplicate', authorize(ROLES.SUPER_ADMIN), validate(formTemplateDuplicateSchema), masterCtrl.duplicateTemplate);
router.put('/master-data/templates/:id/categories', authorize(ROLES.SUPER_ADMIN), validate(categoryTemplateAssignSchema), masterCtrl.assignTemplateCategories);
router.delete('/master-data/templates/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteTemplate);
router.get('/master-data/product-form', requirePermission(P.QUOTE_MASTER_DATA_READ), validate(productFormQuerySchema, 'query'), masterCtrl.resolveProductForm);

// Bulk CSV Imports & Catalogue Exports (SUPER_ADMIN ONLY initially)
router.post('/imports/preview', authorize(ROLES.SUPER_ADMIN), uploadLimiter, uploadCsv.single('file'), importCtrl.previewImport);
router.post('/imports/batches/:batchId/confirm', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, importCtrl.confirmImport);
router.get('/imports/batches', authorize(ROLES.SUPER_ADMIN), importCtrl.listBatches);
router.get('/imports/batches/:batchId', authorize(ROLES.SUPER_ADMIN), importCtrl.getBatchById);
router.get('/imports/template', authorize(ROLES.SUPER_ADMIN), importCtrl.downloadTemplate);
router.get('/imports/batches/:batchId/errors/export', authorize(ROLES.SUPER_ADMIN), importCtrl.exportBatchErrors);
router.get('/exports/products', authorize(ROLES.SUPER_ADMIN), validate(quoteExportProductsQuerySchema, 'query'), importCtrl.exportProducts);

router.get('/rules', requirePermission(P.QUOTE_RULES_READ), validate(quoteRuleListQuerySchema, 'query'), rulesCtrl.listAdminRules);
router.post('/rules', requirePermission(P.QUOTE_RULES_WRITE), validate(quoteCompatibilityRuleCreateSchema), rulesCtrl.createRule);
router.put('/rules/:id', requirePermission(P.QUOTE_RULES_WRITE), validate(quoteCompatibilityRuleUpdateSchema), rulesCtrl.updateRule);
router.patch('/rules/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), rulesCtrl.updateRuleStatus);
router.delete('/rules/:id', authorize(ROLES.SUPER_ADMIN), rulesCtrl.deleteRule);

module.exports = router;
