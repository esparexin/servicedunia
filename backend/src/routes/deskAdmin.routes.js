const express = require('express');
const router = express.Router();

const customerController = require('../controllers/customer.controller');
const deviceController = require('../controllers/device.controller');
const jobSheetController = require('../controllers/jobSheet.controller');
const approvalController = require('../controllers/approval.controller');
const lifecycleController = require('../controllers/lifecycle.controller');
const billingController = require('../controllers/billing.controller');

const { authorize, requirePermission } = require('../middlewares/auth.middleware');
const { PERMISSIONS, ROLES } = require('../constants');
const { sensitiveOpLimiter } = require('../config/security');
const validate = require('../middlewares/validate.middleware');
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

const P = PERMISSIONS;

router.get('/customers', requirePermission(P.DESK_CUSTOMERS_READ), customerController.searchCustomers);
router.get('/customers/:id', requirePermission(P.DESK_CUSTOMERS_READ), customerController.getCustomer);
router.post('/customers', requirePermission(P.DESK_CUSTOMERS_WRITE), validate(createCustomerSchema), customerController.createCustomer);
router.put('/customers/:id', requirePermission(P.DESK_CUSTOMERS_WRITE), validate(updateCustomerSchema), customerController.updateCustomer);

router.get('/devices', requirePermission(P.DESK_DEVICES_READ), deviceController.listDevices);
router.post('/devices', requirePermission(P.DESK_DEVICES_WRITE), validate(createDeviceSchema), deviceController.createDevice);

router.get('/job-sheets', requirePermission(P.DESK_JOBSHEETS_READ), jobSheetController.listJobSheets);
router.get('/job-sheets/:id', requirePermission(P.DESK_JOBSHEETS_READ), jobSheetController.getJobSheet);
router.post('/job-sheets', requirePermission(P.DESK_JOBSHEETS_CREATE), validate(createJobSheetSchema), jobSheetController.createJobSheet);
router.post('/job-sheets/:id/reissue-access', requirePermission(P.DESK_JOBSHEETS_CREATE), jobSheetController.reissueAccessLink);
router.patch('/job-sheets/:id/estimate', requirePermission(P.DESK_ESTIMATES_MANAGE), validate(updateEstimateSchema), approvalController.saveDiagnosisAndEstimate);
router.post('/job-sheets/:id/send-approval', requirePermission(P.DESK_ESTIMATES_MANAGE), approvalController.sendApprovalRequest);
router.post('/job-sheets/:id/resend-approval', requirePermission(P.DESK_ESTIMATES_MANAGE), approvalController.resendApprovalRequest);
router.patch('/job-sheets/:id/lifecycle', requirePermission(P.DESK_REPAIRS_UPDATE), validate(updateJobSheetLifecycleSchema), lifecycleController.updateLifecycle);
router.post('/job-sheets/:id/return-device', requirePermission(P.DESK_REPAIRS_UPDATE), validate(returnDeviceSchema), lifecycleController.returnDevice);
router.post('/job-sheets/:id/notifications/:logId/retry', requirePermission(P.DESK_REPAIRS_UPDATE), lifecycleController.retryNotification);
router.post('/job-sheets/:id/expenses', requirePermission(P.DESK_EXPENSES_MANAGE), validate(addJobExpenseSchema), billingController.addExpense);
router.delete('/job-sheets/:id/expenses/:expenseId', requirePermission(P.DESK_EXPENSES_MANAGE), billingController.removeExpense);
router.post('/job-sheets/:id/bill', requirePermission(P.DESK_BILLING_MANAGE), sensitiveOpLimiter, validate(finalizeBillSchema), billingController.finalizeBill);
router.post('/job-sheets/:id/payments', requirePermission(P.DESK_BILLING_MANAGE), sensitiveOpLimiter, validate(recordPaymentSchema), billingController.recordPayment);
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
router.put('/job-sheets/:id/warranty', requirePermission(P.DESK_DELIVERY_MANAGE), validate(saveWarrantySchema), lifecycleController.saveWarranty);
router.post('/job-sheets/:id/deliver', requirePermission(P.DESK_DELIVERY_MANAGE), sensitiveOpLimiter, validate(deliverJobSheetSchema), lifecycleController.deliverJobSheet);
router.post('/job-sheets/:id/repeat', requirePermission(P.DESK_REPAIRS_UPDATE), validate(createRepeatJobSheetSchema), lifecycleController.createRepeatJobSheet);

module.exports = router;
