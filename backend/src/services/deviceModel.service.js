const DeviceBrand = require('../models/deviceBrand.model');
const DeviceModel = require('../models/deviceModel.model');
const DeskConfig = require('../models/deskConfig.model');
const {
  CONTENT_STATUS,
  DEVICE_TYPES,
  HARDWARE_ARCHITECTURES,
  PUBLICATION_ENTITY_TYPES,
} = require('../constants');
const { DEFAULT_COMMON_PROBLEM_PRESETS } = require('./deskConfigDefaults');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordPublicationAudit } = require('./publication.service');
const { triggerFrontendRevalidation } = require('./revalidation.service');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  resolveCreateStatus,
  stripLegacyFlags,
} = require('./publication.guard');
const { applySlugUpdateToPayload, resolveSlugForCreate, syncSlugLockOnStatus } = require('./slug.service');

const BRAND_POPULATE = { path: 'brand', select: 'name slug publicStatus' };

async function validateModelReferences(payload, existingBrandId) {
  const brandId = payload.brand || existingBrandId;
  if (!brandId) throw Object.assign(new Error('Brand reference is required'), { status: 400 });
  const brand = await DeviceBrand.findById(brandId).select('_id name slug modelFamilies deviceTypes');
  if (!brand) throw Object.assign(new Error('Referenced brand not found'), { status: 400 });

  if (payload.modelFamily && Array.isArray(brand.modelFamilies) && brand.modelFamilies.length > 0) {
    const famMatch = brand.modelFamilies.find(
      (mf) => String(mf.name || '').trim().toLowerCase() === payload.modelFamily.trim().toLowerCase(),
    );
    if (!famMatch) {
      throw Object.assign(
        new Error(`Unknown model family "${payload.modelFamily}" for ${brand.name}`),
        { status: 400 },
      );
    }
    payload.modelFamily = famMatch.name;
  }

  if (Array.isArray(payload.commonSymptomKeys) && payload.commonSymptomKeys.length > 0) {
    const cfg = await DeskConfig.findOne({ key: 'default' }).select('commonProblemPresets');
    const presets = cfg?.commonProblemPresets?.length ? cfg.commonProblemPresets : DEFAULT_COMMON_PROBLEM_PRESETS;
    const presetMap = new Map(presets.map((p) => [p.key.toLowerCase(), p.key]));
    payload.commonSymptomKeys = payload.commonSymptomKeys.map((raw) => {
      const canonical = presetMap.get(String(raw).trim().toLowerCase());
      if (!canonical) throw Object.assign(new Error(`Invalid symptom key: ${raw}`), { status: 400 });
      return canonical;
    });
  }

  return brand;
}

async function listPublicModels(query = {}) {
  const publishedBrands = await DeviceBrand.find({ publicStatus: CONTENT_STATUS.PUBLISHED }).select('_id slug');
  const brandIds = publishedBrands.map((b) => b._id);
  if (brandIds.length === 0) {
    return { items: [], pagination: { page: 1, limit: 20, total: 0, pages: 1 } };
  }

  const filter = { status: CONTENT_STATUS.PUBLISHED };
  if (typeof query.brandSlug === 'string' && query.brandSlug.trim()) {
    const matched = publishedBrands.find((b) => b.slug === query.brandSlug.trim().toLowerCase());
    if (!matched) return { items: [], pagination: { page: 1, limit: 20, total: 0, pages: 1 } };
    filter.brand = matched._id;
  } else if (typeof query.brandId === 'string' && /^[0-9a-fA-F]{24}$/.test(query.brandId.trim())) {
    const matched = publishedBrands.find((b) => String(b._id) === query.brandId.trim());
    if (!matched) return { items: [], pagination: { page: 1, limit: 20, total: 0, pages: 1 } };
    filter.brand = matched._id;
  } else {
    filter.brand = { $in: brandIds };
  }

  if (typeof query.modelFamily === 'string' && query.modelFamily.trim()) {
    filter.modelFamily = new RegExp(`^${escapeRegex(query.modelFamily.trim())}$`, 'i');
  }
  if (typeof query.deviceType === 'string' && Object.values(DEVICE_TYPES).includes(query.deviceType)) {
    filter.deviceType = query.deviceType;
  }
  if (
    typeof query.architecture === 'string' &&
    Object.values(HARDWARE_ARCHITECTURES).includes(query.architecture)
  ) {
    filter.architecture = query.architecture;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [
      { modelName: pattern },
      { modelFamily: pattern },
      { modelIdentifiers: pattern },
      { generation: pattern },
    ];
  }

  return await paginateModel(DeviceModel, {
    filter,
    query,
    populate: BRAND_POPULATE,
    allowedSortFields: ['modelName', 'modelFamily', 'releaseYear', 'createdAt'],
    defaultSortField: 'modelFamily',
    defaultSortOrder: 'asc',
  });
}

async function listAdminModels(query = {}) {
  const filter = {};
  if (typeof query.status === 'string' && Object.values(CONTENT_STATUS).includes(query.status)) {
    filter.status = query.status;
  }
  if (typeof query.brand === 'string' && /^[0-9a-fA-F]{24}$/.test(query.brand.trim())) {
    filter.brand = query.brand.trim();
  }
  if (typeof query.deviceType === 'string' && Object.values(DEVICE_TYPES).includes(query.deviceType)) {
    filter.deviceType = query.deviceType;
  }
  if (
    typeof query.architecture === 'string' &&
    Object.values(HARDWARE_ARCHITECTURES).includes(query.architecture)
  ) {
    filter.architecture = query.architecture;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [
      { modelName: pattern },
      { modelFamily: pattern },
      { modelIdentifiers: pattern },
      { generation: pattern },
      { slug: pattern },
    ];
  }
  return await paginateModel(DeviceModel, {
    filter,
    query,
    populate: BRAND_POPULATE,
    allowedSortFields: ['modelName', 'modelFamily', 'releaseYear', 'status', 'createdAt'],
    defaultSortField: 'modelName',
    defaultSortOrder: 'asc',
  });
}

async function createModel(data, actor) {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);
  const brand = await validateModelReferences(payload);
  const slug = await resolveSlugForCreate({
    sourceText: payload.modelName,
    requestedSlug: payload.slug,
    Model: DeviceModel,
    fieldName: 'modelName',
    scopeFilter: { brand: brand._id },
  });
  const created = await DeviceModel.create({
    ...payload,
    slug,
    status,
    ...(status === CONTENT_STATUS.PUBLISHED ? { slugLocked: true } : {}),
  });
  await created.populate(BRAND_POPULATE);
  if (created.status === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation([`/brands/${brand.slug}`]);
  }
  return created;
}

async function updateModel(id, data, actor) {
  const model = await DeviceModel.findById(id);
  if (!model) throw Object.assign(new Error('Device model not found'), { status: 404 });
  assertCanUpdateContent(model, data, actor);

  const prevBrandId = model.brand ? String(model.brand) : '';
  const payload = stripLegacyFlags(data);
  const brand = await validateModelReferences(payload, model.brand);
  await applySlugUpdateToPayload({
    doc: model,
    payload,
    sourceField: 'modelName',
    Model: DeviceModel,
    scopeFilter: { brand: brand._id },
  });

  Object.assign(model, payload);
  syncSlugLockOnStatus(model, model.status, payload.status);
  await model.save();
  await model.populate(BRAND_POPULATE);
  const paths = [`/brands/${brand.slug}`];
  if (prevBrandId && prevBrandId !== String(brand._id)) {
    const oldBrand = await DeviceBrand.findById(prevBrandId).select('slug');
    if (oldBrand?.slug) paths.push(`/brands/${oldBrand.slug}`);
  }
  triggerFrontendRevalidation(paths);
  return model;
}

async function updateModelStatus(id, status, actor) {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const model = await DeviceModel.findById(id).populate(BRAND_POPULATE);
  if (!model) throw Object.assign(new Error('Device model not found'), { status: 404 });
  const prevStatus = model.status;
  model.status = nextStatus;
  syncSlugLockOnStatus(model, prevStatus, nextStatus);
  await model.save();
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.DEVICE_MODEL,
    entityId: model._id,
    entitySlug: model.slug,
    entityTitle: model.modelName,
    previousStatus: prevStatus,
    nextStatus,
    actor,
  });
  const brandSlug = model.brand?.slug;
  if (brandSlug) triggerFrontendRevalidation([`/brands/${brandSlug}`]);
  return model;
}

async function deleteModel(id, actor) {
  const model = await DeviceModel.findById(id).populate(BRAND_POPULATE);
  if (!model) throw Object.assign(new Error('Device model not found'), { status: 404 });
  assertCanUpdateContent(model, {}, actor);
  const brandSlug = model.brand?.slug;
  await DeviceModel.findByIdAndDelete(id);
  if (brandSlug) triggerFrontendRevalidation([`/brands/${brandSlug}`]);
  return model;
}

module.exports = {
  listPublicModels,
  listAdminModels,
  createModel,
  updateModel,
  updateModelStatus,
  deleteModel,
};
