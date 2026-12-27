const express = require('express');
const router = express.Router();

const adminController = require('../controllers/admin.controller');
const serviceController = require('../controllers/service.controller');
const categoryController = require('../controllers/category.controller');
const bookingController = require('../controllers/booking.controller');
const dashboardController = require('../controllers/dashboard.controller');
const blogController = require('../controllers/blog.controller');
const aboutController = require('../controllers/about.controller');
const settingController = require('../controllers/setting.controller');
const customerController = require('../controllers/customer.controller');
const deviceController = require('../controllers/device.controller');
const jobSheetController = require('../controllers/jobSheet.controller');
const approvalController = require('../controllers/approval.controller');
const lifecycleController = require('../controllers/lifecycle.controller');
const billingController = require('../controllers/billing.controller');
const deskConfigController = require('../controllers/deskConfig.controller');
const publicationController = require('../controllers/publication.controller');

const { protect, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const {
  loginLimiter,
  loginAccountLimiter,
  adminApiLimiter,
  sensitiveOpLimiter,
  uploadLimiter,
} = require('../config/security');
const upload = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');
const { loginSchema, createAdminSchema, updateAdminSchema } = require('../validations/admin.validation');
const { createServiceSchema, updateServiceSchema } = require('../validations/service.validation');
const { updateStatusSchema } = require('../validations/booking.validation');
const {
  createCategorySchema,
  updateCategorySchema,
  createBlogSchema,
  updateBlogSchema,
  updateAboutSchema,
  updateAboutStatusSchema,
  updatePublicationStatusSchema,
  bulkPublicationStatusSchema,
  updateSiteSettingsSchema,
} = require('../validations/content.validation');
const {
  createCustomerSchema,
  updateCustomerSchema,
  createDeviceSchema,
  createJobSheetSchema,
  updateEstimateSchema,
  updateJobSheetLifecycleSchema,
  returnDeviceSchema,
} = require('../validations/operations.validation');
const {
  addJobExpenseSchema,
  finalizeBillSchema,
  recordPaymentSchema,
  reversePaymentSchema,
  refundCreditSchema,
  saveWarrantySchema,
  deliverJobSheetSchema,
  createRepeatJobSheetSchema,
} = require('../validations/billing.validation');
const {
  createDeviceBrandSchema,
  updateDeviceBrandSchema,
  updateBrandPublicStatusSchema,
  updateDeskConfigSchema,
} = require('../validations/deskConfig.validation');

// Auth
router.post('/login', loginLimiter, loginAccountLimiter, validate(loginSchema), adminController.login);

// Protected routes
router.use(protect);
router.use(adminApiLimiter);

router.post('/logout', adminController.logout);
router.get('/profile', adminController.getProfile);
router.get('/dashboard/stats', dashboardController.getDashboard);

// About Us
router.get('/about', aboutController.getAbout);
router.put('/about', validate(updateAboutSchema), aboutController.updateAbout);
router.patch('/about/status', authorize(ROLES.SUPER_ADMIN), validate(updateAboutStatusSchema), aboutController.updateAboutStatus);

// Admins (Users) - SUPER_ADMIN ONLY
router.get('/users', authorize(ROLES.SUPER_ADMIN), adminController.listAdmins);
router.post('/users', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(createAdminSchema), adminController.createAdmin);
router.put('/users/:id', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(updateAdminSchema), adminController.updateAdmin);
router.delete('/users/:id', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, adminController.deleteAdmin);

// Blogs
router.get('/blog', blogController.getAdminBlogs);
router.patch('/blog/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateBlogs);
router.get('/blog/:id/preview', blogController.getAdminBlogPreview);
router.post('/blog', validate(createBlogSchema), blogController.createBlog);
router.put('/blog/:id', validate(updateBlogSchema), blogController.updateBlog);
router.patch('/blog/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), blogController.updateBlogStatus);
router.delete('/blog/:id', blogController.deleteBlog);
router.post('/blog/upload', uploadLimiter, upload.single('image'), upload.verifyImageUpload, blogController.uploadImage);
router.use('/media', require('./media.routes'));

// Categories
router.get('/categories', categoryController.getCategories);
router.patch('/categories/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateCategories);
router.post('/categories', validate(createCategorySchema), categoryController.createCategory);
router.put('/categories/:id', validate(updateCategorySchema), categoryController.updateCategory);
router.patch('/categories/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), categoryController.updateCategoryStatus);
router.delete('/categories/:id', categoryController.deleteCategory);

// Services
router.get('/services', serviceController.getAdminServices);
router.patch('/services/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateServices);
router.post('/services', validate(createServiceSchema), serviceController.createService);
router.put('/services/:id', validate(updateServiceSchema), serviceController.updateService);
router.patch('/services/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), serviceController.updateServiceStatus);
router.patch('/services/:id/popular', authorize(ROLES.SUPER_ADMIN), serviceController.togglePopular);
router.delete('/services/:id', serviceController.deleteService);

// Publication Audit History (SUPER_ADMIN ONLY)
router.get('/publication-audit', authorize(ROLES.SUPER_ADMIN), publicationController.listPublicationAudit);

// Historical Bookings (Read/Status/Delete preserved for historical records)
router.get('/bookings', bookingController.getBookings);
router.get('/bookings/:id', bookingController.getBooking);
router.patch('/bookings/:id/status', validate(updateStatusSchema), bookingController.updateStatus);
router.delete('/bookings/:id', bookingController.deleteBooking);

// Business Operations (Customers, Devices, Job Sheets)
router.get('/customers', customerController.searchCustomers);
router.get('/customers/:id', customerController.getCustomer);
router.post('/customers', validate(createCustomerSchema), customerController.createCustomer);
router.put('/customers/:id', validate(updateCustomerSchema), customerController.updateCustomer);

router.get('/devices', deviceController.listDevices);
router.post('/devices', validate(createDeviceSchema), deviceController.createDevice);

// Service Desk Configuration & Centralized Brand Registry
router.get('/desk/config', deskConfigController.getDeskBootstrap);
router.put('/desk/config', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(updateDeskConfigSchema), deskConfigController.updateDeskConfig);
router.get('/brands', deskConfigController.listAdminBrands);
router.patch('/brands/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateBrands);
router.post('/brands', authorize(ROLES.SUPER_ADMIN), validate(createDeviceBrandSchema), deskConfigController.createBrand);
router.put('/brands/:id', authorize(ROLES.SUPER_ADMIN), validate(updateDeviceBrandSchema), deskConfigController.updateBrand);
router.patch(
  '/brands/:id/public-status',
  authorize(ROLES.SUPER_ADMIN),
  validate(updateBrandPublicStatusSchema),
  deskConfigController.updateBrandPublicStatus,
);
router.use('/models', require('./deviceModel.routes'));

router.get('/job-sheets', jobSheetController.listJobSheets);
router.get('/job-sheets/:id', jobSheetController.getJobSheet);
router.post('/job-sheets', validate(createJobSheetSchema), jobSheetController.createJobSheet);
router.post('/job-sheets/:id/reissue-access', jobSheetController.reissueAccessLink);
router.patch('/job-sheets/:id/estimate', validate(updateEstimateSchema), approvalController.saveDiagnosisAndEstimate);
router.post('/job-sheets/:id/send-approval', approvalController.sendApprovalRequest);
router.post('/job-sheets/:id/resend-approval', approvalController.resendApprovalRequest);
router.patch('/job-sheets/:id/lifecycle', validate(updateJobSheetLifecycleSchema), lifecycleController.updateLifecycle);
router.post('/job-sheets/:id/return-device', validate(returnDeviceSchema), lifecycleController.returnDevice);
router.post('/job-sheets/:id/notifications/:logId/retry', lifecycleController.retryNotification);
router.post('/job-sheets/:id/expenses', validate(addJobExpenseSchema), billingController.addExpense);
router.delete('/job-sheets/:id/expenses/:expenseId', billingController.removeExpense);
router.post('/job-sheets/:id/bill', sensitiveOpLimiter, validate(finalizeBillSchema), billingController.finalizeBill);
router.post('/job-sheets/:id/payments', sensitiveOpLimiter, validate(recordPaymentSchema), billingController.recordPayment);
router.post(
  '/job-sheets/:id/payments/:paymentId/reverse',
  authorize(ROLES.SUPER_ADMIN),
  sensitiveOpLimiter,
  validate(reversePaymentSchema),
  billingController.reversePayment,
);
router.post(
  '/job-sheets/:id/credit-refund',
  authorize(ROLES.SUPER_ADMIN),
  sensitiveOpLimiter,
  validate(refundCreditSchema),
  billingController.refundCredit,
);
router.put('/job-sheets/:id/warranty', validate(saveWarrantySchema), lifecycleController.saveWarranty);
router.post('/job-sheets/:id/deliver', sensitiveOpLimiter, validate(deliverJobSheetSchema), lifecycleController.deliverJobSheet);
router.post('/job-sheets/:id/repeat', validate(createRepeatJobSheetSchema), lifecycleController.createRepeatJobSheet);

// Settings - Admin read, SUPER_ADMIN mutate
router.get('/settings', settingController.getSettings);
router.put('/settings', authorize(ROLES.SUPER_ADMIN), sensitiveOpLimiter, validate(updateSiteSettingsSchema), settingController.updateSettings);
router.post(
  '/settings/upload/:type',
  authorize(ROLES.SUPER_ADMIN),
  uploadLimiter,
  sensitiveOpLimiter,
  upload.single('image'),
  upload.verifyImageUpload,
  settingController.uploadLogo,
);

module.exports = router;
