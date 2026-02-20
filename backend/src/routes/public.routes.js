const express = require('express');
const router = express.Router();

const publicController = require('../controllers/service.controller');
const categoryController = require('../controllers/category.controller');
const bookingController = require('../controllers/booking.controller');
const blogController = require('../controllers/blog.controller');
const settingController = require('../controllers/setting.controller');
const validate = require('../middlewares/validate.middleware');
const { createBookingSchema } = require('../validations/booking.validation');
const rateLimit = require('express-rate-limit');

// Rate limiter for bookings
const bookingLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, // Limit to 5 bookings per 15 min per IP
    message: 'Too many booking attempts, please try again after 15 minutes'
});

// Categories
router.get('/categories', categoryController.getCategories);
router.get('/categories/:slug', categoryController.getCategoryBySlug);

// Services
router.get('/services', publicController.getPublicServices);
router.get('/services/:slug', publicController.getServiceBySlug);

// Blogs
router.get('/blog', blogController.getPublicBlogs);
router.get('/blog/:slug', blogController.getBlogBySlug);

// Bookings
router.post('/bookings', bookingLimiter, validate(createBookingSchema), bookingController.createBooking);

// Settings
router.get('/settings/logo', settingController.getSettings);

module.exports = router;
