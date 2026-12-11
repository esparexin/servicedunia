const Category = require('../models/category.model');
const DeskConfig = require('../models/deskConfig.model');
const DeviceBrand = require('../models/deviceBrand.model');
const Service = require('../models/service.model');
const slugify = require('slugify');
const imageService = require('./image.service');
const { DEFAULT_COMMON_PROBLEM_PRESETS } = require('./deskConfigDefaults');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  resolveCreateStatus,
  stripLegacyFlags,
} = require('./publication.guard');

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;
const VALID_DEVICE_TYPES = new Set(Object.values(DEVICE_TYPES));
const PUBLIC_POPULATE = [
  { path: 'category', select: 'name slug icon status' },
  {
    path: 'supportedBrands',
    select: 'name slug deviceTypes modelFamilies publicStatus',
    match: { publicStatus: CONTENT_STATUS.PUBLISHED },
  },
];
const ADMIN_POPULATE = [
  { path: 'category', select: 'name slug icon status' },
  { path: 'supportedBrands', select: 'name slug deviceTypes publicStatus' },
];

function dedupeTrimmed(values = [], caseInsensitive = false) {
  const seen = new Set();
  const out = [];
  for (const raw of values) {
    const val = String(raw || '').trim();
    if (!val) continue;
    const key = caseInsensitive ? val.toLowerCase() : val;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(val);
  }
  return out;
}

async function validateSymptomKeys(rawKeys) {
  const keys = dedupeTrimmed(rawKeys, true);
  if (keys.length === 0) return [];
  const config = await DeskConfig.findOne({ key: 'default' }).select('commonProblemPresets');
  const presets = config?.commonProblemPresets?.length ? config.commonProblemPresets : DEFAULT_COMMON_PROBLEM_PRESETS;
  const validKeyMap = new Map(presets.map((p) => [p.key.toLowerCase(), p.key]));
  return keys.map((k) => {
    const canonical = validKeyMap.get(k.toLowerCase());
    if (!canonical) throw Object.assign(new Error(`Invalid symptom key in symptomKeys: ${k}`), { status: 400 });
    return canonical;
  });
}

async function normalizeServiceCompatibility(payload) {
  if (Array.isArray(payload.deviceTypes)) {
    payload.deviceTypes = [...new Set(payload.deviceTypes.filter((dt) => VALID_DEVICE_TYPES.has(dt)))];
  }
  if (Array.isArray(payload.supportedModelFamilies)) {
    payload.supportedModelFamilies = dedupeTrimmed(payload.supportedModelFamilies, true);
  }
  if (Array.isArray(payload.symptomKeys)) {
    payload.symptomKeys = await validateSymptomKeys(payload.symptomKeys);
  }
  if (Array.isArray(payload.supportedBrands)) {
    const uniqueBrandIds = dedupeTrimmed(payload.supportedBrands);
    if (uniqueBrandIds.length > 0) {
      const matched = await DeviceBrand.find({ _id: { $in: uniqueBrandIds } }).select('_id modelFamilies');
      if (matched.length !== uniqueBrandIds.length) {
        throw Object.assign(new Error('Invalid brand reference in supportedBrands'), { status: 400 });
      }
      if (Array.isArray(payload.supportedModelFamilies) && payload.supportedModelFamilies.length > 0) {
        const brandFamilies = new Set(matched.flatMap((b) => (b.modelFamilies || []).map((mf) => String(mf.name || '').trim().toLowerCase())));
        if (brandFamilies.size > 0 && payload.supportedModelFamilies.some((fam) => !brandFamilies.has(fam.toLowerCase()))) {
          throw Object.assign(new Error('Unknown model family in supportedModelFamilies'), { status: 400 });
        }
      }
    }
    payload.supportedBrands = uniqueBrandIds;
  }
}

const listPublic = async (query = {}) => {
  const hasSearch = typeof query.q === 'string' && query.q.trim().length > 0;

  // Strictly PUBLISHED services belonging to a PUBLISHED parent category.
  const eligibleCategories = await Category.find({ status: CONTENT_STATUS.PUBLISHED }).select('_id');
  const eligibleIds = eligibleCategories.map((c) => String(c._id));
  if (eligibleIds.length === 0) return [];

  const filter = { status: CONTENT_STATUS.PUBLISHED, isDeleted: false };
  if (query.nav === 'true' || query.navOnly === true) {
    filter.navVisible = { $ne: false };
  }

  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) {
    const requestedCatId = query.category.trim();
    if (!eligibleIds.includes(requestedCatId)) return [];
    filter.category = requestedCatId;
  } else {
    filter.category = { $in: eligibleIds };
  }

  if (query.isPopular === 'true' || query.isPopular === true) {
    filter.isPopular = true;
  } else if (query.isPopular === 'false' || query.isPopular === false) {
    filter.isPopular = false;
  }

  if (hasSearch) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [
      { title: pattern },
      { shortDescription: pattern },
      { 'seo.keywords': pattern },
      { supportedModelFamilies: pattern },
      { symptomKeys: pattern },
    ];
  }

  return await Service.find(filter).populate(PUBLIC_POPULATE).select('-__v');
};

const listAdmin = async (query = {}) => {
  const filter = { isDeleted: false };
  if (typeof query.category === 'string' && OBJECT_ID_RE.test(query.category.trim())) filter.category = query.category.trim();
  if (query.isPopular === 'true' || query.isPopular === true) filter.isPopular = true;
  if (query.isPopular === 'false' || query.isPopular === false) filter.isPopular = false;
  if (typeof query.status === 'string' && Object.values(CONTENT_STATUS).includes(query.status)) filter.status = query.status;
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: pattern }, { shortDescription: pattern }, { slug: pattern }, { 'seo.keywords': pattern }];
  }
  return await paginateModel(Service, {
    filter,
    query,
    populate: ADMIN_POPULATE,
    allowedSortFields: ['createdAt', 'title', 'status', 'isPopular'],
  });
};

const getBySlug = async (slug) => {
  const service = await Service.findOne({
    slug,
    status: CONTENT_STATUS.PUBLISHED,
    isDeleted: false,
  }).populate(PUBLIC_POPULATE);
  if (!service || !service.category || service.category.status !== CONTENT_STATUS.PUBLISHED) {
    throw Object.assign(new Error('Service not found'), { status: 404 });
  }
  return service;
};

const getById = async (id) => {
  const service = await Service.findById(id).populate(ADMIN_POPULATE);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  return service;
};

const create = async (data, adminId, actor) => {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);

  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;
  await normalizeServiceCompatibility(payload);

  const slug = slugify(payload.title, { lower: true, strict: true });
  const existing = await Service.findOne({ slug });
  if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });

  return await Service.create({ ...payload, slug, status, createdBy: adminId });
};

const update = async (id, data, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, data, actor);

  const payload = stripLegacyFlags(data);
  if (payload.categoryId && !payload.category) payload.category = payload.categoryId;
  delete payload.categoryId;
  await normalizeServiceCompatibility(payload);

  if (payload.title && payload.title !== service.title) {
    payload.slug = slugify(payload.title, { lower: true, strict: true });
    const existing = await Service.findOne({ slug: payload.slug, _id: { $ne: id } });
    if (existing) throw Object.assign(new Error('Service with this title already exists'), { status: 400 });
  }

  if (payload.image && service.image && payload.image.public_id !== service.image.public_id) {
    await imageService.deleteImage(service.image.public_id);
  }
  if (payload.seo && typeof payload.seo === 'object') {
    service.seo = { ...(service.seo?.toObject ? service.seo.toObject() : service.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(service, payload);
  await service.save();
  await service.populate(ADMIN_POPULATE);
  return service;
};

const updateStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  service.status = nextStatus;
  await service.save();
  await service.populate(ADMIN_POPULATE);
  return service;
};

const softDelete = async (id, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, {}, actor);

  service.isDeleted = true;
  service.deletedAt = new Date();
  if (service.image && service.image.public_id) {
    await imageService.deleteImage(service.image.public_id);
  }
  return await service.save();
};

const togglePopular = async (id, actor) => {
  const service = await Service.findById(id);
  if (!service) throw Object.assign(new Error('Service not found'), { status: 404 });
  assertCanUpdateContent(service, {}, actor);
  service.isPopular = !service.isPopular;
  return await service.save();
};

module.exports = {
  listPublic,
  listAdmin,
  get: getBySlug,
  getById,
  create,
  update,
  updateStatus,
  delete: softDelete,
  togglePopular,
};
