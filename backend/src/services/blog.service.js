const Blog = require('../models/blog.model');
const slugify = require('slugify');

const getAllBlogs = async () => await Blog.find({ isPublished: true }).sort({ createdAt: -1 });
const getAdminBlogs = async () => await Blog.find().sort({ createdAt: -1 });

const getBySlug = async (slug) => {
    const blog = await Blog.findOne({ slug, isPublished: true });
    if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });
    return blog;
};

const createBlog = async (data) => {
    const payload = { ...data };
    const slug = slugify(payload.title, { lower: true, strict: true });
    return await Blog.create({ ...payload, slug });
};

const updateBlog = async (id, data) => {
    const blog = await Blog.findById(id);
    if (!blog) throw Object.assign(new Error('Blog post not found'), { status: 404 });

    const payload = { ...data };

    if (payload.title) payload.slug = slugify(payload.title, { lower: true, strict: true });

    if (payload.seo && typeof payload.seo === 'object') {
        blog.seo = { ...(blog.seo?.toObject ? blog.seo.toObject() : blog.seo || {}), ...payload.seo };
        delete payload.seo;
    }

    Object.assign(blog, payload);
    await blog.save();
    return blog;
};

const deleteBlog = async (id) => await Blog.findByIdAndDelete(id);

module.exports = { getAllBlogs, getAdminBlogs, getBySlug, createBlog, updateBlog, deleteBlog };
