const express = require('express');
const {
  adminQuoteCategoryCreateSchema,
  adminQuoteCategoryUpdateSchema,
  adminQuoteImageCreateSchema,
  adminQuoteImageUpdateSchema,
  adminQuoteProductCreateSchema,
  adminQuoteProductUpdateSchema,
  adminQuoteRelationshipCreateSchema,
  adminQuoteRelationshipUpdateSchema,
  adminQuoteVariantCreateSchema,
  adminQuoteVariantUpdateSchema,
  categoryAttributeAssignSchema,
  categoryTemplateAssignSchema,
  formTemplateCreateSchema,
  formTemplateDuplicateSchema,
  formTemplateUpdateSchema,
  masterAttributeCreateSchema,
  masterAttributeUpdateSchema,
  masterModelCreateSchema,
  masterModelUpdateSchema,
  masterUnitCreateSchema,
  masterUnitUpdateSchema,
  productFormQuerySchema,
  quoteCategoryListQuerySchema,
  quoteCompatibilityRuleCreateSchema,
  quoteCompatibilityRuleUpdateSchema,
  quoteExportProductsQuerySchema,
  quoteProductListQuerySchema,
  quoteRuleListQuerySchema,
  updatePublicationStatusSchema,
} = require('@servicedunia/contracts');
const router = express.Router();
const catalogueCtrl = require('../controllers/quoteCatalogueAdmin.controller');
const masterCtrl = require('../controllers/quoteMasterData.controller');
const importCtrl = require('../controllers/quoteImportExport.controller');
const rulesCtrl = require('../controllers/quoteCompatibilityRules.controller');
const { ROLES } = require('../constants');
const { authorize } = require('../middlewares/auth.middleware');
const { sensitiveOpLimiter, uploadLimiter } = require('../config/security');
const { uploadCsv } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');

router.get('/categories', validate(quoteCategoryListQuerySchema, 'query'), catalogueCtrl.listCategories);
router.post('/categories', validate(adminQuoteCategoryCreateSchema), catalogueCtrl.createCategory);
router.put('/categories/:id', validate(adminQuoteCategoryUpdateSchema), catalogueCtrl.updateCategory);
router.patch(
  '/categories/:id/status',
  authorize(ROLES.SUPER_ADMIN),
  validate(updatePublicationStatusSchema),
  catalogueCtrl.updateCategoryStatus,
);
router.delete('/categories/:id', authorize(ROLES.SUPER_ADMIN), catalogueCtrl.deleteCategory);

router.get('/products', validate(quoteProductListQuerySchema, 'query'), catalogueCtrl.listProducts);
router.get('/products/:id', catalogueCtrl.getProductById);
router.post('/products', validate(adminQuoteProductCreateSchema), catalogueCtrl.createProduct);
router.put('/products/:id', validate(adminQuoteProductUpdateSchema), catalogueCtrl.updateProduct);
router.patch(
  '/products/:id/status',
  authorize(ROLES.SUPER_ADMIN),
  validate(updatePublicationStatusSchema),
  catalogueCtrl.updateProductStatus,
);
router.delete('/products/:id', catalogueCtrl.deleteProduct);

router.post('/products/:productId/variants', validate(adminQuoteVariantCreateSchema), catalogueCtrl.createVariant);
router.put('/products/:productId/variants/:id', validate(adminQuoteVariantUpdateSchema), catalogueCtrl.updateVariant);
router.delete('/products/:productId/variants/:id', catalogueCtrl.deleteVariant);

router.post('/products/:productId/images', validate(adminQuoteImageCreateSchema), catalogueCtrl.addImage);
router.patch('/products/:productId/images/:id', validate(adminQuoteImageUpdateSchema), catalogueCtrl.updateImage);
router.delete('/products/:productId/images/:id', catalogueCtrl.deleteImage);

router.post(
  '/products/:productId/relationships',
  validate(adminQuoteRelationshipCreateSchema),
  catalogueCtrl.createRelationship,
);
router.patch(
  '/products/:productId/relationships/:id',
  validate(adminQuoteRelationshipUpdateSchema),
  catalogueCtrl.updateRelationship,
);
router.delete('/products/:productId/relationships/:id', catalogueCtrl.deleteRelationship);

router.get('/master-data/units', masterCtrl.listUnits);
router.post('/master-data/units', validate(masterUnitCreateSchema), masterCtrl.createUnit);
router.put('/master-data/units/:id', validate(masterUnitUpdateSchema), masterCtrl.updateUnit);
router.delete('/master-data/units/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteUnit);

router.get('/master-data/models', masterCtrl.listModels);
router.post('/master-data/models', validate(masterModelCreateSchema), masterCtrl.createModel);
router.put('/master-data/models/:id', validate(masterModelUpdateSchema), masterCtrl.updateModel);
router.delete('/master-data/models/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteModel);

router.get('/master-data/attributes', masterCtrl.listAttributes);
router.post('/master-data/attributes', validate(masterAttributeCreateSchema), masterCtrl.createAttribute);
router.put('/master-data/attributes/:id', validate(masterAttributeUpdateSchema), masterCtrl.updateAttribute);
router.delete('/master-data/attributes/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteAttribute);

router.get('/master-data/categories/:categoryId/attributes', masterCtrl.listCategoryAttributes);
router.put(
  '/master-data/categories/:categoryId/attributes',
  validate(categoryAttributeAssignSchema),
  masterCtrl.assignCategoryAttributes,
);

router.get('/master-data/templates', masterCtrl.listTemplates);
router.get('/master-data/templates/:id', masterCtrl.getTemplateById);
router.post('/master-data/templates', validate(formTemplateCreateSchema), masterCtrl.createTemplate);
router.put('/master-data/templates/:id', validate(formTemplateUpdateSchema), masterCtrl.updateTemplate);
router.post('/master-data/templates/:id/duplicate', validate(formTemplateDuplicateSchema), masterCtrl.duplicateTemplate);
router.put(
  '/master-data/templates/:id/categories',
  validate(categoryTemplateAssignSchema),
  masterCtrl.assignTemplateCategories,
);
router.delete('/master-data/templates/:id', authorize(ROLES.SUPER_ADMIN), masterCtrl.deleteTemplate);
router.get('/master-data/product-form', validate(productFormQuerySchema, 'query'), masterCtrl.resolveProductForm);

router.post('/imports/preview', uploadLimiter, uploadCsv.single('file'), importCtrl.previewImport);
router.post('/imports/batches/:batchId/confirm', sensitiveOpLimiter, importCtrl.confirmImport);
router.get('/imports/batches', importCtrl.listBatches);
router.get('/imports/batches/:batchId', importCtrl.getBatchById);
router.get('/imports/template', importCtrl.downloadTemplate);
router.get('/imports/batches/:batchId/errors/export', importCtrl.exportBatchErrors);
router.get('/exports/products', validate(quoteExportProductsQuerySchema, 'query'), importCtrl.exportProducts);

router.get('/rules', validate(quoteRuleListQuerySchema, 'query'), rulesCtrl.listAdminRules);
router.post('/rules', validate(quoteCompatibilityRuleCreateSchema), rulesCtrl.createRule);
router.put('/rules/:id', validate(quoteCompatibilityRuleUpdateSchema), rulesCtrl.updateRule);
router.patch('/rules/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), rulesCtrl.updateRuleStatus);
router.delete('/rules/:id', authorize(ROLES.SUPER_ADMIN), rulesCtrl.deleteRule);

module.exports = router;
