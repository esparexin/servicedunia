const { ERROR_CODES } = require('@servicedunia/contracts');
const { sendError } = require('../utils/response');

/**
 * Zod Validation Middleware (Zod v4 compatible) emitting structured fieldErrors.
 */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issues = Array.isArray(result.error?.issues)
      ? result.error.issues
      : Array.isArray(result.error?.errors)
        ? result.error.errors
        : [];
    const fieldErrors = {};
    const message =
      issues
        .map((issue) => {
          const path = Array.isArray(issue.path) && issue.path.length > 0 ? issue.path.join('.') : 'body';
          if (path !== 'body' && !fieldErrors[path]) {
            fieldErrors[path] = issue.message;
          }
          return `${path} - ${issue.message}`;
        })
        .join(', ') || 'Validation failed';
    return sendError(res, message, 400, req.originalUrl, {
      code: ERROR_CODES.VALIDATION_ERROR,
      fieldErrors,
      retryable: false,
    });
  }
  req.body = result.data;
  return next();
};

module.exports = validate;
