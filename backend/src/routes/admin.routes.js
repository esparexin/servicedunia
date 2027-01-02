const express = require('express');
const router = express.Router();

const adminController = require('../controllers/admin.controller');
const auditController = require('../controllers/audit.controller');
const rbacController = require('../controllers/rbac.controller');
const serviceController = require('../controllers/service.controller');
const categoryController = require('../controllers/category.controller');
const bookingController = require('../controllers/booking.controller');
const dashboardController = require('../controllers/dashboard.controller');
const blogController = require('../controllers/blog.controller');
const aboutController = require('../controllers/about.controller');
const settingController = require('../controllers/setting.controller');
const deskConfigController = require('../controllers/deskConfig.controller');
const publicationController = require('../controllers/publication.controller');

const { allowAuthenticatedStaff, authorize, denyUndeclaredAccess, protect, requirePermission } = require('../middlewares/auth.middleware');
const { PERMISSIONS, ROLES } = require('../constants');
const { loginLimiter, loginAccountLimiter, adminApiLimiter, sensitiveOpLimiter, uploadLimiter } = require('../config/security');
const upload = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');
const { loginSchema, createAdminSchema, updateAdminSchema } = require('../validations/admin.validation');
const { createServiceSchema, updateServiceSchema } = require('../validations/service.validation');
const { updateStatusSchema } = require('../validations/booking.validation');
const {
  createCategorySchema, updateCategorySchema, createBlogSchema, updateBlogSchema,
  updateAboutSchema, updateAboutStatusSchema, updatePublicationStatusSchema, bulkPublicationStatusSchema, updateSiteSettingsSchema,
} = require('../validations/content.validation');
const {
  createDeviceBrandSchema, updateDeviceBrandSchema, updateBrandPublicStatusSchema, updateDeskConfigSchema,
} = require('../validations/deskConfig.validation');

const P = PERMISSIONS;

// Auth
router.post('/login', loginLimiter, loginAccountLimiter, validate(loginSchema), adminController.login);

// Protected routes (deny-by-default enforced)
router.use(protect);
router.use(adminApiLimiter);

router.post('/logout', allowAuthenticatedStaff(), adminController.logout);
router.get('/profile', allowAuthenticatedStaff(), adminController.getProfile);
router.get('/dashboard/stats', requirePermission(P.CMS_OVERVIEW_READ, P.DESK_OVERVIEW_READ), dashboardController.getDashboard);
router.get('/shared/repair-options', requirePermission(P.SHARED_REPAIR_OPTIONS_READ), deskConfigController.getSharedRepairOptions);

// Platform Administration - SUPER_ADMIN ONLY
router.get('/roles', authorize(ROLES.SUPER_ADMIN), rbacController.getRolesMatrix);
router.get('/audit-logs', authorize(ROLES.SUPER_ADMIN), auditController.listAuditLogs);
router.get('/users', authorize(ROLES.SUPER_ADMIN), adminController.listAdmins);
router.post('/users', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(createAdminSchema), adminController.createAdmin);
router.put('/users/:id', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(updateAdminSchema), adminController.updateAdmin);
router.delete('/users/:id', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, adminController.deleteAdmin);

// About Us
router.get('/about', requirePermission(P.CMS_ABOUT_READ), aboutController.getAbout);
router.put('/about', requirePermission(P.CMS_ABOUT_WRITE), validate(updateAboutSchema), aboutController.updateAbout);
router.patch('/about/status', authorize(ROLES.SUPER_ADMIN), validate(updateAboutStatusSchema), aboutController.updateAboutStatus);

// Blogs
router.get('/blog', requirePermission(P.CMS_BLOGS_READ), blogController.getAdminBlogs);
router.patch('/blog/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateBlogs);
router.get('/blog/:id/preview', requirePermission(P.CMS_BLOGS_READ), blogController.getAdminBlogPreview);
router.post('/blog', requirePermission(P.CMS_BLOGS_WRITE), validate(createBlogSchema), blogController.createBlog);
router.put('/blog/:id', requirePermission(P.CMS_BLOGS_WRITE), validate(updateBlogSchema), blogController.updateBlog);
router.patch('/blog/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), blogController.updateBlogStatus);
router.delete('/blog/:id', requirePermission(P.CMS_BLOGS_WRITE), blogController.deleteBlog);
router.use('/media', require('./media.routes'));

// Categories
router.get('/categories', requirePermission(P.CMS_CATEGORIES_READ), categoryController.getCategories);
router.patch('/categories/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateCategories);
router.post('/categories', requirePermission(P.CMS_CATEGORIES_WRITE), validate(createCategorySchema), categoryController.createCategory);
router.put('/categories/:id', requirePermission(P.CMS_CATEGORIES_WRITE), validate(updateCategorySchema), categoryController.updateCategory);
router.patch('/categories/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), categoryController.updateCategoryStatus);
router.delete('/categories/:id', requirePermission(P.CMS_CATEGORIES_WRITE), categoryController.deleteCategory);

// Services
router.get('/services', requirePermission(P.CMS_SERVICES_READ), serviceController.getAdminServices);
router.patch('/services/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateServices);
router.post('/services', requirePermission(P.CMS_SERVICES_WRITE), validate(createServiceSchema), serviceController.createService);
router.put('/services/:id', requirePermission(P.CMS_SERVICES_WRITE), validate(updateServiceSchema), serviceController.updateService);
router.patch('/services/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), serviceController.updateServiceStatus);
router.patch('/services/:id/popular', authorize(ROLES.SUPER_ADMIN), serviceController.togglePopular);
router.delete('/services/:id', requirePermission(P.CMS_SERVICES_WRITE), serviceController.deleteService);

// Publication Audit History (SUPER_ADMIN ONLY)
router.get('/publication-audit', authorize(ROLES.SUPER_ADMIN), publicationController.listPublicationAudit);

// Historical Inquiries
router.get('/bookings', requirePermission(P.CMS_INQUIRIES_READ), bookingController.getBookings);
router.get('/bookings/:id', requirePermission(P.CMS_INQUIRIES_READ), bookingController.getBooking);
router.patch('/bookings/:id/status', requirePermission(P.CMS_INQUIRIES_UPDATE), validate(updateStatusSchema), bookingController.updateStatus);
router.delete('/bookings/:id', authorize(ROLES.SUPER_ADMIN), bookingController.deleteBooking);

// Service Desk Configuration & Centralized Brand Registry
router.get('/desk/config', requirePermission(P.DESK_CONFIG_READ), deskConfigController.getDeskBootstrap);
router.put('/desk/config', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(updateDeskConfigSchema), deskConfigController.updateDeskConfig);
router.get('/brands', requirePermission(P.SHARED_BRANDS_READ), deskConfigController.listAdminBrands);
router.patch('/brands/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateBrands);
router.post('/brands', authorize(ROLES.SUPER_ADMIN), validate(createDeviceBrandSchema), deskConfigController.createBrand);
router.put('/brands/:id', authorize(ROLES.SUPER_ADMIN), validate(updateDeviceBrandSchema), deskConfigController.updateBrand);
router.patch('/brands/:id/public-status', authorize(ROLES.SUPER_ADMIN), validate(updateBrandPublicStatusSchema), deskConfigController.updateBrandPublicStatus);
router.use('/models', require('./deviceModel.routes'));
router.use('/', require('./deskAdmin.routes'));

// Settings - SUPER_ADMIN ONLY
router.get('/settings', authorize(ROLES.SUPER_ADMIN), settingController.getSettings);
router.put('/settings', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(updateSiteSettingsSchema), settingController.updateSettings);
router.post('/settings/upload/:type', authorize(ROLES.SUPER_ADMIN), uploadLimiter, sensitiveOpLimiter, upload.single('image'), upload.verifyImageUpload, settingController.uploadLogo);
router.use('/quote', require('./quoteAdmin.routes'));
router.use('/quotations', require('./quotationAdmin.routes'));

router.use(denyUndeclaredAccess);

module.exports = router;
