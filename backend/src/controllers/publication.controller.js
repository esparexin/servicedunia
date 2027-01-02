const {
  bulkPublicationResultDtoSchema,
  publicationAuditLogDtoSchema,
} = require('@servicedunia/contracts');
const Service = require('../models/service.model');
const Category = require('../models/category.model');
const Blog = require('../models/blog.model');
const DeviceBrand = require('../models/deviceBrand.model');
const DeviceModel = require('../models/deviceModel.model');
const { PUBLICATION_ENTITY_TYPES } = require('../constants');
const publicationService = require('../services/publication.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapPaginatedDto, mapPublicationAuditLogDto } = require('../mappers/content.mapper');

function createBulkHandler(Model, entityType, extra = {}) {
  return asyncHandler(async (req, res) => {
    const result = await publicationService.bulkUpdatePublicationStatus({
      Model,
      entityType,
      ids: req.body.ids,
      status: req.body.status,
      actor: req.admin,
      ...extra,
    });
    return sendSuccess(res, bulkPublicationResultDtoSchema.parse(result));
  });
}

exports.bulkUpdateServices = createBulkHandler(Service, PUBLICATION_ENTITY_TYPES.SERVICE);
exports.bulkUpdateCategories = createBulkHandler(Category, PUBLICATION_ENTITY_TYPES.CATEGORY, { titleField: 'name' });
exports.bulkUpdateBlogs = createBulkHandler(Blog, PUBLICATION_ENTITY_TYPES.BLOG);
exports.bulkUpdateBrands = createBulkHandler(DeviceBrand, PUBLICATION_ENTITY_TYPES.BRAND, {
  statusField: 'publicStatus',
  titleField: 'name',
});
exports.bulkUpdateModels = createBulkHandler(DeviceModel, PUBLICATION_ENTITY_TYPES.DEVICE_MODEL, {
  titleField: 'modelName',
});

exports.listPublicationAudit = asyncHandler(async (req, res) => {
  const result = await publicationService.listPublicationAudit(req.query);
  return sendSuccess(res, mapPaginatedDto(result, publicationAuditLogDtoSchema, mapPublicationAuditLogDto));
});
