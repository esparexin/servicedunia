const { serviceDtoSchema } = require('@servicedunia/contracts');
const serviceService = require('../services/service.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapPaginatedDto, mapServiceDto } = require('../mappers/content.mapper');

exports.getPublicServices = asyncHandler(async (req, res) => {
  const services = await serviceService.listPublic(req.query);
  return sendSuccess(res, services.map(mapServiceDto));
});

exports.getServiceBySlug = asyncHandler(async (req, res) => {
  const service = await serviceService.get(req.params.slug);
  return sendSuccess(res, mapServiceDto(service));
});

exports.getAdminServices = asyncHandler(async (req, res) => {
  const services = await serviceService.listAdmin(req.query);
  return sendSuccess(res, mapPaginatedDto(services, serviceDtoSchema, mapServiceDto));
});

exports.createService = asyncHandler(async (req, res) => {
  const service = await serviceService.create(req.body, req.admin.id, req.admin);
  return sendSuccess(res, mapServiceDto(service), 201);
});

exports.updateService = asyncHandler(async (req, res) => {
  const service = await serviceService.update(req.params.id, req.body, req.admin);
  return sendSuccess(res, mapServiceDto(service));
});

exports.updateServiceStatus = asyncHandler(async (req, res) => {
  const service = await serviceService.updateStatus(req.params.id, req.body.status, req.admin);
  return sendSuccess(res, mapServiceDto(service));
});

exports.togglePopular = asyncHandler(async (req, res) => {
  const service = await serviceService.togglePopular(req.params.id, req.admin);
  return sendSuccess(res, mapServiceDto(service));
});

exports.deleteService = asyncHandler(async (req, res) => {
  await serviceService.delete(req.params.id, req.admin);
  return sendSuccess(res, { message: 'Service deleted successfully' });
});
