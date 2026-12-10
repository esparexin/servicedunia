const slugify = require('slugify');
const Blog = require('../models/blog.model');
const { CONTENT_STATUS, CONTENT_TYPES } = require('../constants');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  resolveCreateStatus,
  stripLegacyFlags,
} = require('./publication.guard');

const ALLOWED_TYPES = new Set(Object.values(CONTENT_TYPES));

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const getAllBlogs = async (query = {}) => {
  const hasSearch = typeof query.q === 'string' && query.q.trim().length > 0;
  const hasTag = typeof query.tag === 'string' && query.tag.trim().length > 0;
  const includeArchived =
    query.includeArchived === 'true' || query.includeArchived === true || hasSearch || hasTag;

  const filter = {
    status: includeArchived
      ? { $in: [CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED] }
      : CONTENT_STATUS.PUBLISHED,
  };

  if (typeof query.contentType === 'string' && ALLOWED_TYPES.has(query.contentType)) {
    filter.contentType = query.contentType;
  }
  if (hasTag) {
    filter.tags = new RegExp(`^${escapeRegex(query.tag.trim())}$`, 'i');
  }
  if (hasSearch) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: pattern }, { excerpt: pattern }, { content: pattern }, { tags: pattern }];
  }

  return await Blog.find(filter).sort({ createdAt: -1 });
};

const getAdminBlogs = async () => await Blog.find().sort({ createdAt: -1 });

const getAdminById = async (id) => {
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  return blog;
};

const getBySlug = async (slug) => {
  const blog = await Blog.findOne({
    slug,
    status: { $in: [CONTENT_STATUS.PUBLISHED, CONTENT_STATUS.ARCHIVED] },
  });
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  return blog;
};

const createBlog = async (data, actor) => {
  const status = resolveCreateStatus(data, actor);
  const payload = stripLegacyFlags(data);
  const slug = slugify(payload.title, { lower: true, strict: true });
  return await Blog.create({ ...payload, slug, status });
};

const updateBlog = async (id, data, actor) => {
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  assertCanUpdateContent(blog, data, actor);

  const payload = stripLegacyFlags(data);
  if (payload.title) payload.slug = slugify(payload.title, { lower: true, strict: true });

  if (payload.seo && typeof payload.seo === 'object') {
    blog.seo = { ...(blog.seo?.toObject ? blog.seo.toObject() : blog.seo || {}), ...payload.seo };
    delete payload.seo;
  }

  Object.assign(blog, payload);
  await blog.save();
  return blog;
};

const updateBlogStatus = async (id, status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  blog.status = nextStatus;
  await blog.save();
  return blog;
};

const deleteBlog = async (id, actor) => {
  const blog = await Blog.findById(id);
  if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
  assertCanUpdateContent(blog, {}, actor);
  return await Blog.findByIdAndDelete(id);
};

module.exports = {
  getAllBlogs,
  getAdminBlogs,
  getAdminById,
  getBySlug,
  createBlog,
  updateBlog,
  updateBlogStatus,
  deleteBlog,
};
