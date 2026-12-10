const customerService = require('../services/customer.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.searchCustomers = asyncHandler(async (req, res) => {
  const customers = await customerService.searchCustomers(req.query.q);
  return sendSuccess(res, customers);
});

exports.getCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomerById(req.params.id);
  return sendSuccess(res, customer);
});

exports.createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(req.body);
  return sendSuccess(res, customer, 201);
});

exports.updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body, req.admin?._id);
  return sendSuccess(res, customer);
});
