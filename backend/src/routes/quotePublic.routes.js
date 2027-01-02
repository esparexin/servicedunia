const express = require('express');
const {
  storeQuerySchema, customerEnquiryCreateSchema,
  guestProfileUpdateSchema,
  guestQuotationEmailUpdateSchema,
  publicFacetQuerySchema,
  publicQuoteProductQuerySchema,
} = require('@servicedunia/contracts');
const router = express.Router();
const ctrl = require('../controllers/quotePublic.controller');
const rulesCtrl = require('../controllers/quoteCompatibilityRules.controller');
const { approvalLimiter } = require('../config/security');
const {
  enforceGuestCsrf,
  requireGuestSession,
  resolveGuestSession,
} = require('../middlewares/guestSession.middleware');
const validate = require('../middlewares/validate.middleware');

const store = require('../controllers/storefront.controller');
router.get('/storefront', validate(storeQuerySchema, 'query'), store.publicSections);
router.get('/products', validate(publicQuoteProductQuerySchema, 'query'), ctrl.listProducts);
router.get('/products/:slug', ctrl.getProductBySlug);
router.get('/products/:productIdOrSlug/recommendations', ctrl.listRecommendations);
router.get('/categories', ctrl.listCategories);
router.get('/categories/:slug', ctrl.getCategoryBySlug);
router.get('/brands', ctrl.listBrands);
router.get('/facets', validate(publicFacetQuerySchema, 'query'), ctrl.getFacets);
router.get('/rules', rulesCtrl.listPublicRules);

router.post(
  '/enquiries',
  approvalLimiter,
  enforceGuestCsrf,
  resolveGuestSession,
  validate(customerEnquiryCreateSchema),
  ctrl.createEnquiry,
);
router.get('/guest/quotations', resolveGuestSession, ctrl.listGuestQuotations);
router.patch(
  '/guest/profile',
  approvalLimiter,
  enforceGuestCsrf,
  resolveGuestSession,
  validate(guestProfileUpdateSchema),
  ctrl.updateGuestProfile,
);
router.patch(
  '/guest/quotations/:id/email',
  approvalLimiter,
  enforceGuestCsrf,
  requireGuestSession,
  validate(guestQuotationEmailUpdateSchema),
  ctrl.updateGuestQuotationEmail,
);
router.get('/guest/quotations/:id/pdf', requireGuestSession, ctrl.downloadGuestQuotationPdf);

module.exports = router;
