const { sendError } = require('../utils/response');

/**
 * Centralized Error Handler Middleware
 */
const errorHandler = (err, req, res, _next) => {
    console.error(`[Error] ${err.stack || err.message}`);

    const status = err.status || 500;
    const message = err.message || 'Internal Server Error';

    // Custom Mongoose Error handling
    if (err.name === 'ValidationError') {
        const msg = Object.values(err.errors).map(val => val.message).join(', ');
        return sendError(res, msg, 400, req.originalUrl);
    }

    if (err.code === 11000) {
        return sendError(res, 'Duplicate field value entered', 400, req.originalUrl);
    }

    if (err.name === 'CastError') {
        return sendError(res, `Resource not found with id of ${err.value}`, 404, req.originalUrl);
    }

    // Final catch-all for specified response contract
    return sendError(res, message, status, req.originalUrl);
};

module.exports = errorHandler;
