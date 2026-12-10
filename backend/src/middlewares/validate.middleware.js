const { sendError } = require('../utils/response');

/**
 * Zod Validation Middleware (Zod v4 compatible)
 */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issues = Array.isArray(result.error?.issues)
      ? result.error.issues
      : Array.isArray(result.error?.errors)
        ? result.error.errors
        : [];
    const message =
      issues
        .map((issue) => {
          const path = Array.isArray(issue.path) && issue.path.length > 0 ? issue.path.join('.') : 'body';
          return `${path} - ${issue.message}`;
        })
        .join(', ') || 'Validation failed';
    return sendError(res, message, 400, req.originalUrl);
  }
  req.body = result.data;
  return next();
};

module.exports = validate;
