const Category = require('../models/category.model');
const Service = require('../models/service.model');
const mediaLifecycle = require('./mediaLifecycle.service');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordPublicationAudit } = require('./publication.service');
const { triggerFrontendRevalidation } = require('./revalidation.service');
const { applySlugUpdateToPayload, resolveSlugForCreate, syncSlugLockOnStatus } = require('./slug.service');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  assertPublishableContent,
  resolveCreateStatus,
  stripLegacyFlags,
} = require('./publication.guard');

const DEVICE_TYPE_PRIORITY = { LAPTOP: 10, MACBOOK: 20, DESKTOP: 30, STORAGE: 40 };

function resolveCategorySortOrder(cat) {
  if (typeof cat?.sortOrder === 'number' && Number.isFinite(cat.sortOrder)) return cat.sortOrder;
  const types = Array.isArray(cat?.deviceTypes) ? cat.deviceTypes : [];
  for (const [dt, order] of Object.entries(DEVICE_TYPE_PRIORITY)) {
    if (types.includes(dt)) return order;
  }
  return 100;
}

const list = async (isAdmin = false, { navOnly = false } = {}) => {
  const filter = isAdmin ? {} : { status: CONTENT_STATUS.PUBLISHED };
  if (!isAdmin && navOnly) {
    filter.navVisible = { $ne: false };
  }
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
  return [...categories].sort(
    (a, b) => resolveCategorySortOrder(a) - resolveCategorySortOrder(b) || (a.name || '').localeCompare(b.name || ''),
  );
};

const listAdminPaginated = async (query = {}) => {
  const filter = {};
  if (typeof query.status === 'string' && Object.values(CONTENT_STATUS).includes(query.status)) {
    filter.status = query.status;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ name: pattern }, { slug: pattern }, { description: pattern }];
  }
  return await paginateModel(Category, {
    filter,
    query,
    allowedSortFields: ['name', 'sortOrder', 'createdAt', 'status'],
    defaultSortField: 'name',
    defaultSortOrder: 'asc',
  });
};

const get = async (slug, isAdmin = false) => {
  const filter = isAdmin ? { slug } : { slug, status: CONTENT_STATUS.PUBLISHED };
  const category = await Category.findOne(filter);
  if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
  return category;
};

const create = async (data, actor) => {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);
  assertPublishableContent(payload, status);
  if (Array.isArray(payload.images)) payload.images = normalizeGalleryInput(payload.images);
  const slug = await resolveSlugForCreate({
    sourceText: payload.name,
    requestedSlug: payload.slug,
    Model: Category,
    fieldName: 'name',
  });
  const slugLocked = status === CONTENT_STATUS.PUBLISHED;
  const category = await Category.create({ ...payload, slug, status, ...(slugLocked ? { slugLocked: true } : {}) });
  await mediaLifecycle.markMediaSaved(category.images || []);
  return category;
};

const update = async (id, data, actor) => {
  const category = await Category.findById(id);
  if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
  assertCanUpdateContent(category, data, actor);

  const payload = stripLegacyFlags(data);
  await applySlugUpdateToPayload({ doc: category, payload, sourceField: 'name', Model: Category });
  const previousImages = Array.isArray(payload.images) ? [...(category.images || [])] : [];
  if (Array.isArray(payload.images)) {
    payload.images = normalizeGalleryInput(payload.images);
  }
  if (payload.seo && typeof payload.seo === 'object') {
    category.seo = { ...(category.seo?.toObject ? category.seo.toObject() : category.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(category, payload);
  assertPublishableContent(category, category.status);
  syncSlugLockOnStatus(category, category.status, payload.status);
  await category.save();
  if (previousImages.length > 0) {
    await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, category.images);
  } else {
    await mediaLifecycle.markMediaSaved(category.images || []);
  }
  triggerFrontendRevalidation(['/', '/services', '/sitemap.xml', `/services/${category.slug}`]);
  return category;
};

const updateStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const category = await Category.findById(id);
  if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
  assertPublishableContent(category, nextStatus);
  const prevStatus = category.status;
  category.status = nextStatus;
  syncSlugLockOnStatus(category, prevStatus, nextStatus);
  await category.save();
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.CATEGORY,
    entityId: category._id,
    entitySlug: category.slug,
    entityTitle: category.name,
    previousStatus: prevStatus,
    nextStatus,
    actor,
  });
  triggerFrontendRevalidation(['/', '/services', '/sitemap.xml', `/services/${category.slug}`]);
  return category;
};

const deleteCategory = async (id, actor) => {
  const category = await Category.findById(id);
  if (!category) throw Object.assign(new Error('Category not found'), { status: 404 });
  assertCanUpdateContent(category, {}, actor);
  const inUse = await Service.exists({ category: category._id, isDeleted: { $in: [false, true] } });
  if (inUse) {
    throw Object.assign(new Error('Category has assigned services and cannot be deleted'), { status: 409 });
  }
  const previousImages = [...(category.images || [])];
  const deleted = await Category.findByIdAndDelete(id);
  await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, []);
  triggerFrontendRevalidation(['/', '/services', `/services/${category.slug}`]);
  return deleted;
};

module.exports = {
  list,
  listAdminPaginated,
  get,
  create,
  update,
  updateStatus,
  delete: deleteCategory,
};
