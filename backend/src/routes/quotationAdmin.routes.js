const express = require('express');
const {
  adminQuotationItemsResolveSchema,
  adminQuotationListQuerySchema,
  adminQuotationStatusUpdateSchema,
} = require('@servicedunia/contracts');
const router = express.Router();
const ctrl = require('../controllers/quoteAdmin.controller');
const { sensitiveOpLimiter } = require('../config/security');
const validate = require('../middlewares/validate.middleware');

router.get('/', validate(adminQuotationListQuerySchema, 'query'), ctrl.listQuotations);
router.get('/metrics', ctrl.getMetrics);
router.get('/:id', ctrl.getQuotationById);
router.patch('/:id/status', sensitiveOpLimiter, validate(adminQuotationStatusUpdateSchema), ctrl.updateQuotationStatus);
router.patch('/:id/items', sensitiveOpLimiter, validate(adminQuotationItemsResolveSchema), ctrl.resolveQuotationItems);
router.get('/:id/pdf', ctrl.downloadQuotationPdf);

module.exports = router;
