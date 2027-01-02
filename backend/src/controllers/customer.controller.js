const { customerDtoSchema } = require('@servicedunia/contracts');
const customerService = require('../services/customer.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapCustomerDto, mapOpsPaginatedDto } = require('../mappers/operations.mapper');

exports.searchCustomers = asyncHandler(async (req, res) => {
  const result = await customerService.listCustomersPaginated(req.query);
  return sendSuccess(res, mapOpsPaginatedDto(result, customerDtoSchema, mapCustomerDto));
});

exports.getCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomerById(req.params.id);
  return sendSuccess(res, mapCustomerDto(customer));
});

exports.createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(req.body);
  return sendSuccess(res, mapCustomerDto(customer), 201);
});

exports.updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body, req.admin?._id);
  return sendSuccess(res, mapCustomerDto(customer));
});
