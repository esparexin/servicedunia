const mongoose = require('mongoose');
const Blog = require('../models/blog.model');
const DeviceModel = require('../models/deviceModel.model');
const mediaLifecycle = require('./mediaLifecycle.service');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
const {
  CONTENT_STATUS,
  CONTENT_TYPES,
  KNOWLEDGE_TOPICS,
  OS_PLATFORMS,
  PUBLICATION_ENTITY_TYPES,
} = require('../constants');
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

const ALLOWED_TYPES = new Set(Object.values(CONTENT_TYPES));
const ALLOWED_TOPICS = new Set(Object.values(KNOWLEDGE_TOPICS));
const ALLOWED_OS = new Set(Object.values(OS_PLATFORMS));

function buildPublicBlogFilter(query = {}) {
  const hasSearch = typeof query.q === 'string' && query.q.trim().length > 0;
  const hasTag = typeof query.tag === 'string' && query.tag.trim().length > 0;

  // Public Content Archive exposes strictly PUBLISHED articles; DRAFT and retired ARCHIVED stay excluded.
  const filter = { status: CONTENT_STATUS.PUBLISHED };
  if (query.nav === 'true' || query.navOnly === true) {
    filter.navVisible = { $ne: false };
  }
  if (typeof query.contentType === 'string' && ALLOWED_TYPES.has(query.contentType)) {
    filter.contentType = query.contentType;
  }
  if (typeof query.topic === 'string' && ALLOWED_TOPICS.has(query.topic)) {
    filter.topic = query.topic;
  }
  if (typeof query.os === 'string' && ALLOWED_OS.has(query.os)) {
    filter.osPlatforms = query.os;
  }
  if (typeof query.brand === 'string' && query.brand.trim()) {
    const brandSlug = query.brand.trim().toLowerCase();
    filter.$and = [...(filter.$and || []), { $or: [{ relatedBrandSlugs: brandSlug }, { tags: brandSlug }] }];
  }
  if (typeof query.symptom === 'string' && query.symptom.trim()) {
    const symTag = query.symptom.trim().toLowerCase().replace(/_/g, '-');
    filter.$and = [...(filter.$and || []), { tags: symTag }];
  }
  if (hasTag) {
    filter.tags = new RegExp(`^${escapeRegex(query.tag.trim())}$`, 'i');
  }
  if (hasSearch) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: pattern }, { excerpt: pattern }, { quickAnswer: pattern }, { content: pattern }, { tags: pattern }];
  }
  return filter;
}

const getAllBlogs = async (query = {}) => {
  const filter = buildPublicBlogFilter(query);
  const cursor = Blog.find(filter).sort({ createdAt: -1 });
  return typeof cursor?.limit === 'function' ? await cursor.limit(200) : await cursor;
};

const listPublicPaginated = async (query = {}) => {
  const filter = buildPublicBlogFilter(query);
  return await paginateModel(Blog, {
    filter,
    query,
    allowedSortFields: ['createdAt', 'updatedAt', 'title'],
    defaultSortField: 'createdAt',
    defaultSortOrder: 'desc',
  });
};

const toUniqueIds = (ids) => Array.from(new Set(ids.map((v) => String(v))));
const hasModelDb = () => DeviceModel.find !== mongoose.Model.find || mongoose.connection.readyState === 1;

async function validateRelatedModelIds(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return ids;
  const uniqueIds = toUniqueIds(ids);
  if (!hasModelDb()) return uniqueIds;
  const count = await DeviceModel.countDocuments({ _id: { $in: uniqueIds } });
  if (count !== uniqueIds.length) throw Object.assign(new Error('Invalid DeviceModel reference in relatedModelIds'), { status: 400 });
  return uniqueIds;
}

const getAdminBlogs = async (query = {}) => {
  const filter = {};
  if (typeof query.status === 'string' && Object.values(CONTENT_STATUS).includes(query.status)) {
    filter.status = query.status;
  }
  if (typeof query.contentType === 'string' && ALLOWED_TYPES.has(query.contentType)) {
    filter.contentType = query.contentType;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: pattern }, { excerpt: pattern }, { tags: pattern }, { slug: pattern }];
  }
  return await paginateModel(Blog, {
    filter,
    query,
    allowedSortFields: ['createdAt', 'title', 'status', 'contentType'],
  });
};

const getAdminById = async (id) => {
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  return blog;
};

async function filterPublishedModelIds(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const uniqueIds = toUniqueIds(ids);
  if (!hasModelDb()) return uniqueIds;
  const rows = await DeviceModel.find({ _id: { $in: uniqueIds }, status: CONTENT_STATUS.PUBLISHED })
    .populate({ path: 'brand', select: 'publicStatus' }).select('_id brand');
  return rows.filter((row) => row.brand?.publicStatus === CONTENT_STATUS.PUBLISHED).map((row) => String(row._id));
}

const getBySlug = async (slug) => {
  const blog = await Blog.findOne({ slug, status: CONTENT_STATUS.PUBLISHED });
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  if (Array.isArray(blog.relatedModelIds) && blog.relatedModelIds.length > 0) {
    blog.relatedModelIds = await filterPublishedModelIds(blog.relatedModelIds);
  }
  return blog;
};

const blogRevalidationPaths = (blog) => ['/blog', '/sitemap.xml', '/services', `/blog/${blog.slug}`];

const createBlog = async (data, actor) => {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);
  assertPublishableContent(payload, status);
  if (Array.isArray(payload.images)) {
    payload.images = normalizeGalleryInput(payload.images);
    payload.image = payload.images[0]?.secure_url || '';
    payload.imageAlt = payload.images[0]?.alt || undefined;
  }
  if (Array.isArray(payload.relatedModelIds)) {
    payload.relatedModelIds = await validateRelatedModelIds(payload.relatedModelIds);
  }
  const slug = await resolveSlugForCreate({
    sourceText: payload.title,
    requestedSlug: payload.slug,
    Model: Blog,
    fieldName: 'title',
  });
  const slugLocked = status === CONTENT_STATUS.PUBLISHED;
  const blog = await Blog.create({ ...payload, slug, status, ...(slugLocked ? { slugLocked: true } : {}) });
  await mediaLifecycle.markMediaSaved(blog.images || []);
  if (blog.status === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation(blogRevalidationPaths(blog));
  }
  return blog;
};

const updateBlog = async (id, data, actor) => {
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  assertCanUpdateContent(blog, data, actor);

  const payload = stripLegacyFlags(data);
  if (Array.isArray(payload.relatedModelIds)) {
    payload.relatedModelIds = await validateRelatedModelIds(payload.relatedModelIds);
  }
  await applySlugUpdateToPayload({ doc: blog, payload, sourceField: 'title', Model: Blog });
  const previousImages = Array.isArray(payload.images)
    ? [...(blog.images || []), ...(blog.image ? [blog.image] : [])]
    : [];
  if (Array.isArray(payload.images)) {
    payload.images = normalizeGalleryInput(payload.images);
    payload.image = payload.images[0]?.secure_url || '';
    payload.imageAlt = payload.images[0]?.alt || undefined;
  }

  if (payload.seo && typeof payload.seo === 'object') {
    blog.seo = { ...(blog.seo?.toObject ? blog.seo.toObject() : blog.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(blog, payload);
  assertPublishableContent(blog, blog.status);
  syncSlugLockOnStatus(blog, blog.status, payload.status);
  await blog.save();
  if (previousImages.length > 0) {
    await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, blog.images);
  } else {
    await mediaLifecycle.markMediaSaved(blog.images || []);
  }
  triggerFrontendRevalidation(blogRevalidationPaths(blog));
  return blog;
};

const updateBlogStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  assertPublishableContent(blog, nextStatus);
  const prevStatus = blog.status;
  blog.status = nextStatus;
  syncSlugLockOnStatus(blog, prevStatus, nextStatus);
  await blog.save();
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.BLOG,
    entityId: blog._id,
    entitySlug: blog.slug,
    entityTitle: blog.title,
    previousStatus: prevStatus,
    nextStatus,
    actor,
  });
  triggerFrontendRevalidation(blogRevalidationPaths(blog));
  return blog;
};

const deleteBlog = async (id, actor) => {
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  assertCanUpdateContent(blog, {}, actor);
  const previousImages = [...(blog.images || []), ...(blog.image ? [blog.image] : [])];
  const deleted = await Blog.findByIdAndDelete(id);
  await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, []);
  triggerFrontendRevalidation(blogRevalidationPaths(blog));
  return deleted;
};

module.exports = {
  buildPublicBlogFilter,
  getAllBlogs,
  listPublicPaginated,
  getAdminBlogs,
  getAdminById,
  getBySlug,
  createBlog,
  updateBlog,
  updateBlogStatus,
  deleteBlog,
};
