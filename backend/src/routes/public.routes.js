const express = require('express');
const router = express.Router();

const healthController = require('../controllers/health.controller');
const aboutController = require('../controllers/about.controller');
const publicController = require('../controllers/service.controller');
const categoryController = require('../controllers/category.controller');
const blogController = require('../controllers/blog.controller');
const settingController = require('../controllers/setting.controller');
const approvalController = require('../controllers/approval.controller');
const deskConfigController = require('../controllers/deskConfig.controller');
const deviceModelController = require('../controllers/deviceModel.controller');
const { approvalLimiter, publicReadLimiter } = require('../config/security');
const validate = require('../middlewares/validate.middleware');
const { confirmApprovalDecisionSchema } = require('../validations/operations.validation');

router.use(publicReadLimiter);

// Health / Readiness (exempt from publicReadLimiter via extraSkip)
router.get('/health', healthController.getHealth);

// About Us (published only)
router.get('/about', aboutController.getPublicAbout);

// Categories
router.get('/categories', categoryController.getCategories);
router.get('/categories/:slug', categoryController.getCategoryBySlug);

// Services
router.get('/services', publicController.getPublicServices);
router.get('/services/:slug', publicController.getServiceBySlug);

// Blogs
router.get('/blog', blogController.getPublicBlogs);
router.get('/blog/:slug', blogController.getBlogBySlug);

// Settings & Published Brands
router.get('/settings/logo', settingController.getPublicSettings);
router.get('/brands', deskConfigController.listPublicBrands);
router.get('/brands/:slug', deskConfigController.getPublicBrandBySlug);
router.get('/models', deviceModelController.getPublicModels);

// Secure Customer Job Sheet & Option A Email Link Confirmation
router.get('/jobsheets/:token', approvalLimiter, approvalController.getPublicJobSheet);
router.post(
  '/jobsheets/:token/approval/confirm',
  approvalLimiter,
  validate(confirmApprovalDecisionSchema),
  approvalController.confirmPublicApprovalDecision,
);

// SmartQuote Public Catalogue & Guest Quotations
router.use('/quote', require('./quotePublic.routes'));

module.exports = router;
