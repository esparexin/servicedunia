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
    const slug = slugify(data.title, { lower: true, strict: true });
    return await Blog.create({ ...data, slug });
};

const updateBlog = async (id, data) => {
    if (data.title) data.slug = slugify(data.title, { lower: true, strict: true });
    return await Blog.findByIdAndUpdate(id, data, { new: true });
};

const deleteBlog = async (id) => await Blog.findByIdAndDelete(id);

module.exports = { getAllBlogs, getAdminBlogs, getBySlug, createBlog, updateBlog, deleteBlog };
