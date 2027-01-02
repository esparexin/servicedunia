const billingService = require('../services/billing.service');
const expenseService = require('../services/expense.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapAdminJobSheetDto } = require('../mappers/operations.mapper');

exports.addExpense = asyncHandler(async (req, res) => {
  const jobSheet = await expenseService.addExpense(req.params.id, req.body, req.admin?._id);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin), 201);
});

exports.removeExpense = asyncHandler(async (req, res) => {
  const jobSheet = await expenseService.removeExpense(req.params.id, req.params.expenseId);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin));
});

exports.finalizeBill = asyncHandler(async (req, res) => {
  const result = await billingService.finalizeBill(req.params.id, req.body, req.admin?._id);
  return sendSuccess(res, mapAdminJobSheetDto(result.jobSheet, { payments: result.payments }, req.admin));
});

exports.recordPayment = asyncHandler(async (req, res) => {
  const result = await billingService.recordPayment(req.params.id, req.body, req.admin?._id);
  return sendSuccess(
    res,
    mapAdminJobSheetDto(result.jobSheet, { payments: result.payments, latestTransaction: result.transaction }, req.admin),
    201,
  );
});

exports.reversePayment = asyncHandler(async (req, res) => {
  const result = await billingService.reversePayment(req.params.id, req.params.paymentId, req.body, req.admin);
  return sendSuccess(
    res,
    mapAdminJobSheetDto(result.jobSheet, { payments: result.payments, latestTransaction: result.transaction }, req.admin),
  );
});

exports.refundCredit = asyncHandler(async (req, res) => {
  const result = await billingService.refundCustomerCredit(req.params.id, req.body, req.admin);
  return sendSuccess(
    res,
    mapAdminJobSheetDto(result.jobSheet, { payments: result.payments, latestTransaction: result.transaction }, req.admin),
    201,
  );
});
