const express = require('express');
const {
  adminQuotationItemsResolveSchema,
  adminQuotationListQuerySchema,
  adminQuotationStatusUpdateSchema,
} = require('@servicedunia/contracts');
const router = express.Router();
const ctrl = require('../controllers/quoteAdmin.controller');
const { PERMISSIONS } = require('../constants');
const { requirePermission } = require('../middlewares/auth.middleware');
const { sensitiveOpLimiter } = require('../config/security');
const validate = require('../middlewares/validate.middleware');

const P = PERMISSIONS;

router.get('/', requirePermission(P.QUOTE_QUOTATIONS_READ), validate(adminQuotationListQuerySchema, 'query'), ctrl.listQuotations);
router.get('/metrics', requirePermission(P.QUOTE_QUOTATIONS_METRICS), ctrl.getMetrics);
router.get('/:id', requirePermission(P.QUOTE_QUOTATIONS_READ), ctrl.getQuotationById);
router.patch('/:id/status', requirePermission(P.QUOTE_QUOTATIONS_STATUS), sensitiveOpLimiter, validate(adminQuotationStatusUpdateSchema), ctrl.updateQuotationStatus);
router.patch('/:id/items', requirePermission(P.QUOTE_QUOTATIONS_PRICE), sensitiveOpLimiter, validate(adminQuotationItemsResolveSchema), ctrl.resolveQuotationItems);
router.get('/:id/pdf', requirePermission(P.QUOTE_QUOTATIONS_EXPORT), ctrl.downloadQuotationPdf);

module.exports = router;
