const { sendError } = require('../utils/response');

/**
 * Zod Validation Middleware
 */
const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        const message = result.error.errors.map(e => `${e.path.join('.')} - ${e.message}`).join(', ');
        return sendError(res, message, 400, req.originalUrl);
    }
    next();
};

module.exports = validate;
