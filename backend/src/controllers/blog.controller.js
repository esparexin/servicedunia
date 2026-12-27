const { blogDtoSchema, mediaUploadResultSchema } = require('@servicedunia/contracts');
const blogService = require('../services/blog.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const imageService = require('../services/image.service');
const { mapBlogDto, mapPaginatedDto } = require('../mappers/content.mapper');

exports.getPublicBlogs = asyncHandler(async (req, res) => {
  if (req.query.page !== undefined || req.query.limit !== undefined || req.query.paginated === 'true') {
    const result = await blogService.listPublicPaginated(req.query);
    return sendSuccess(res, mapPaginatedDto(result, blogDtoSchema, mapBlogDto));
  }
  const blogs = await blogService.getAllBlogs(req.query);
  return sendSuccess(res, blogs.map(mapBlogDto));
});

exports.getBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await blogService.getBySlug(req.params.slug);
  return sendSuccess(res, mapBlogDto(blog));
});

exports.getAdminBlogs = asyncHandler(async (req, res) => {
  const result = await blogService.getAdminBlogs(req.query);
  return sendSuccess(res, mapPaginatedDto(result, blogDtoSchema, mapBlogDto));
});

exports.getAdminBlogPreview = asyncHandler(async (req, res) => {
  const blog = await blogService.getAdminById(req.params.id);
  return sendSuccess(res, mapBlogDto(blog));
});

exports.createBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.createBlog(req.body, req.admin);
  return sendSuccess(res, mapBlogDto(blog), 201);
});

exports.updateBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.updateBlog(req.params.id, req.body, req.admin);
  return sendSuccess(res, mapBlogDto(blog));
});

exports.updateBlogStatus = asyncHandler(async (req, res) => {
  const blog = await blogService.updateBlogStatus(req.params.id, req.body.status, req.admin);
  return sendSuccess(res, mapBlogDto(blog));
});

exports.deleteBlog = asyncHandler(async (req, res) => {
  await blogService.deleteBlog(req.params.id, req.admin);
  return sendSuccess(res, { message: 'Blog deleted' });
});

exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw Object.assign(new Error('No image file uploaded'), { status: 400 });
  const result = await imageService.uploadFromBuffer(req.file.buffer, 'servicedunia/blogs', {
    filenameHint: req.file.originalname,
  });
  const payload = mediaUploadResultSchema.parse({
    url: result.secure_url,
    public_id: result.public_id,
    ...(typeof result.width === 'number' && result.width > 0 ? { width: Math.round(result.width) } : {}),
    ...(typeof result.height === 'number' && result.height > 0 ? { height: Math.round(result.height) } : {}),
  });
  return sendSuccess(res, payload);
});
