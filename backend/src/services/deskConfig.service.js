const { resolveBusinessSettings } = require('@servicedunia/contracts');
const DeviceBrand = require('../models/deviceBrand.model');
const { getOperationsConfig } = require('../config/operations');
const { APPS, AUDIT_ACTION_TYPES, CONTENT_STATUS, DEVICE_TYPES, PUBLICATION_ENTITY_TYPES } = require('../constants');
const settingService = require('./setting.service');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordAuditEvent } = require('./audit.service');
const { recordPublicationAudit } = require('./publication.service');
const { triggerFrontendRevalidation } = require('./revalidation.service');
const { assertCanTransitionStatus, resolveCreateStatus } = require('./publication.guard');
const { applySlugUpdateToPayload, resolveSlugForCreate, syncSlugLockOnStatus } = require('./slug.service');
const {
  DEFAULT_COMMON_PROBLEM_PRESETS,
  buildBrandSlug,
  ensureDeskDefaults,
  normalizeAliases,
  normalizeCommonProblemPresets,
  normalizeModelFamilies,
} = require('./deskConfigDefaults');

async function listBrands({ scope = 'desk', deviceType } = {}) {
  await ensureDeskDefaults();
  const filter = {};
  if (scope === 'public') {
    filter.publicStatus = CONTENT_STATUS.PUBLISHED;
  } else if (scope === 'desk') {
    filter.deskEnabled = true;
  }

  if (typeof deviceType === 'string' && Object.values(DEVICE_TYPES).includes(deviceType)) {
    filter.deviceTypes = deviceType;
  }

  return await DeviceBrand.find(filter).sort({ sortOrder: 1, name: 1 });
}

async function getPublicBrandBySlug(slug) {
  await ensureDeskDefaults();
  const cleanSlug = String(slug || '').trim().toLowerCase();
  let brand = await DeviceBrand.findOne({ slug: cleanSlug, publicStatus: CONTENT_STATUS.PUBLISHED });
  if (!brand && cleanSlug) {
    const aliasPattern = new RegExp(`^${escapeRegex(cleanSlug.replace(/-/g, ' '))}$`, 'i');
    brand = await DeviceBrand.findOne({ aliases: aliasPattern, publicStatus: CONTENT_STATUS.PUBLISHED });
  }
  if (!brand) throw Object.assign(new Error('Brand not found'), { status: 404 });
  return brand;
}

async function listAdminBrandsPaginated(query = {}) {
  await ensureDeskDefaults();
  const filter = {};
  if (typeof query.publicStatus === 'string' && Object.values(CONTENT_STATUS).includes(query.publicStatus)) {
    filter.publicStatus = query.publicStatus;
  }
  if (query.deskEnabled === 'true') filter.deskEnabled = true;
  if (query.deskEnabled === 'false') filter.deskEnabled = false;
  if (typeof query.deviceType === 'string' && Object.values(DEVICE_TYPES).includes(query.deviceType)) {
    filter.deviceTypes = query.deviceType;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ name: pattern }, { slug: pattern }, { aliases: pattern }, { 'modelFamilies.name': pattern }];
  }
  return await paginateModel(DeviceBrand, {
    filter,
    query,
    allowedSortFields: ['sortOrder', 'name', 'publicStatus', 'createdAt'],
    defaultSortField: 'sortOrder',
    defaultSortOrder: 'asc',
  });
}

async function getDeskBootstrap() {
  const [configDoc, brands, settings] = await Promise.all([
    ensureDeskDefaults(),
    listBrands({ scope: 'desk' }),
    settingService.getPublicSettings(),
  ]);
  const ops = getOperationsConfig();
  const biz = resolveBusinessSettings(settings);

  return {
    config: {
      enabledDeviceTypes: configDoc.enabledDeviceTypes,
      enabledFulfillmentModes: configDoc.enabledFulfillmentModes,
      enabledPaymentMethods: configDoc.enabledPaymentMethods,
      physicalConditionPresets: configDoc.physicalConditionPresets,
      receivedAccessoriesPresets: configDoc.receivedAccessoriesPresets,
      commonProblemPresets:
        Array.isArray(configDoc.commonProblemPresets) && configDoc.commonProblemPresets.length > 0
          ? configDoc.commonProblemPresets
          : DEFAULT_COMMON_PROBLEM_PRESETS,
      warrantyDurationPresets: configDoc.warrantyDurationPresets,
      defaultWarrantyDays: configDoc.defaultWarrantyDays,
      nonGstNotice: configDoc.nonGstNotice,
      updatedAt: configDoc.updatedAt,
    },
    brands,
    prefixes: {
      jobSheet: ops.jobSheetPrefix,
      bill: ops.billPrefix,
      receipt: ops.receiptPrefix,
    },
    approvalRequestTtlHours: ops.approvalRequestTtlHours,
    postClosureAccessDays: ops.postClosureAccessDays,
    business: {
      brandName: biz.brandName,
      phoneDisplay: biz.phoneDisplay,
      email: biz.email,
      city: biz.address.city,
      district: biz.address.district,
      serviceAreas: (settings.serviceAreas || []).map(({ name, district, state, isPrimary }) => ({
        name,
        district,
        state,
        isPrimary,
      })),
    },
  };
}

async function getSharedRepairOptions() {
  const [configDoc, brands] = await Promise.all([ensureDeskDefaults(), listBrands({ scope: 'desk' })]);
  const commonProblemPresets = configDoc.commonProblemPresets?.length ? configDoc.commonProblemPresets : DEFAULT_COMMON_PROBLEM_PRESETS;
  return { brands, commonProblemPresets };
}

async function updateDeskConfig(payload = {}, actorOrId) {
  const actor = actorOrId && typeof actorOrId === 'object' ? actorOrId : actorOrId ? { _id: actorOrId } : null;
  const config = await ensureDeskDefaults();
  const fields = [
    'enabledDeviceTypes', 'enabledFulfillmentModes', 'enabledPaymentMethods', 'physicalConditionPresets',
    'receivedAccessoriesPresets', 'commonProblemPresets', 'warrantyDurationPresets', 'defaultWarrantyDays', 'nonGstNotice',
  ];
  const changedFields = [];
  for (const field of fields) {
    if (payload[field] !== undefined) {
      changedFields.push(field);
      config[field] = field === 'commonProblemPresets' ? normalizeCommonProblemPresets(payload[field]) : payload[field];
    }
  }
  config.updatedBy = actor?._id || null;
  await config.save();
  await recordAuditEvent({
    actor, app: APPS.DESK, action: AUDIT_ACTION_TYPES.DESK_CONFIG_UPDATE, resourceType: 'DeskConfig',
    resourceId: String(config._id || 'default'), summary: `Updated Desk configuration (${changedFields.join(', ') || 'no-op'})`,
    metadata: { changedFields },
  }, { strict: true });
  return await getDeskBootstrap();
}

async function createBrand(payload, actor) {
  const slug = await resolveSlugForCreate({ sourceText: payload.name, requestedSlug: payload.slug, Model: DeviceBrand, fieldName: 'name', slugBuilder: buildBrandSlug });
  const publicStatus = resolveCreateStatus({ status: payload.publicStatus }, actor);
  const created = await DeviceBrand.create({
    name: payload.name.trim(),
    slug,
    deviceTypes: payload.deviceTypes,
    modelFamilies: normalizeModelFamilies(payload.modelFamilies),
    parentBrandSlug: String(payload.parentBrandSlug || '').trim().toLowerCase(),
    aliases: normalizeAliases(payload.aliases),
    relationshipNote: String(payload.relationshipNote || '').trim(),
    ...(payload.repairProfile ? { repairProfile: payload.repairProfile } : {}),
    deskEnabled: payload.deskEnabled !== false,
    publicStatus,
    ...(publicStatus === CONTENT_STATUS.PUBLISHED ? { slugLocked: true } : {}),
    sortOrder: Number.isFinite(payload.sortOrder) ? payload.sortOrder : 0,
  });
  if (publicStatus === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation([`/brands/${created.slug}`, '/quote', '/sitemap.xml']);
  }
  return created;
}

async function updateBrand(id, payload, actor) {
  const brand = await DeviceBrand.findById(id);
  if (!brand) throw Object.assign(new Error('Brand not found'), { status: 404 });

  const slugPatch = { name: payload.name, slug: payload.slug };
  await applySlugUpdateToPayload({ doc: brand, payload: slugPatch, sourceField: 'name', statusField: 'publicStatus', Model: DeviceBrand, slugBuilder: buildBrandSlug });
  if (slugPatch.slug) brand.slug = slugPatch.slug;
  if (slugPatch.slugLocked) brand.slugLocked = true;
  if (payload.name !== undefined) brand.name = payload.name.trim();
  if (payload.deviceTypes !== undefined) brand.deviceTypes = payload.deviceTypes;
  if (payload.modelFamilies !== undefined) brand.modelFamilies = normalizeModelFamilies(payload.modelFamilies);
  if (payload.parentBrandSlug !== undefined) brand.parentBrandSlug = String(payload.parentBrandSlug || '').trim().toLowerCase();
  if (payload.aliases !== undefined) brand.aliases = normalizeAliases(payload.aliases);
  if (payload.relationshipNote !== undefined) brand.relationshipNote = String(payload.relationshipNote || '').trim();
  if (payload.repairProfile !== undefined) brand.repairProfile = payload.repairProfile;
  if (payload.deskEnabled !== undefined) brand.deskEnabled = Boolean(payload.deskEnabled);
  if (payload.sortOrder !== undefined) brand.sortOrder = payload.sortOrder;
  if (payload.publicStatus !== undefined && payload.publicStatus !== brand.publicStatus) {
    const prevStatus = brand.publicStatus;
    brand.publicStatus = assertCanTransitionStatus(payload.publicStatus, actor);
    syncSlugLockOnStatus(brand, prevStatus, brand.publicStatus);
  }

  await brand.save();
  triggerFrontendRevalidation([`/brands/${brand.slug}`, '/quote', '/sitemap.xml']);
  return brand;
}

async function updateBrandPublicStatus(id, publicStatus, actor) {
  const brand = await DeviceBrand.findById(id);
  if (!brand) throw Object.assign(new Error('Brand not found'), { status: 404 });
  const prevStatus = brand.publicStatus;
  brand.publicStatus = assertCanTransitionStatus(publicStatus, actor);
  syncSlugLockOnStatus(brand, prevStatus, brand.publicStatus);
  await brand.save();
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.BRAND,
    entityId: brand._id,
    entitySlug: brand.slug,
    entityTitle: brand.name,
    previousStatus: prevStatus,
    nextStatus: brand.publicStatus,
    actor,
  });
  triggerFrontendRevalidation([`/brands/${brand.slug}`, '/quote', '/sitemap.xml']);
  return brand;
}

module.exports = {
  ensureDeskDefaults,
  listBrands,
  getPublicBrandBySlug,
  listAdminBrandsPaginated,
  getDeskBootstrap,
  getSharedRepairOptions,
  updateDeskConfig,
  createBrand,
  updateBrand,
  updateBrandPublicStatus,
};
