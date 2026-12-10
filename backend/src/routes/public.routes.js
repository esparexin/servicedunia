const express = require('express');
const router = express.Router();

const healthController = require('../controllers/health.controller');
const aboutController = require('../controllers/about.controller');
const publicController = require('../controllers/service.controller');
const categoryController = require('../controllers/category.controller');
const blogController = require('../controllers/blog.controller');
const settingController = require('../controllers/setting.controller');

// Health / Readiness
router.get('/health', healthController.getHealth);

// About Us (published only)
router.get('/about', aboutController.getPublicAbout);

// Categories
router.get('/categories', categoryController.getCategories);
router.get('/categories/:slug', categoryController.getCategoryBySlug);

// Services
router.get('/services', publicController.getPublicServices);
router.get('/services/:slug', publicController.getServiceBySlug);

// Blogs
router.get('/blog', blogController.getPublicBlogs);
router.get('/blog/:slug', blogController.getBlogBySlug);

// Settings
router.get('/settings/logo', settingController.getSettings);

module.exports = router;
