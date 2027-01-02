const { ERROR_CODES, parseWithContractSchema } = require('@servicedunia/contracts');
const { sendError } = require('../utils/response');

/**
 * Zod Validation Middleware using centralized contract parser emitting structured fieldErrors.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
  const result = parseWithContractSchema(schema, req[source]);
  if (!result.ok) {
    return sendError(res, result.message, 400, req.originalUrl, {
      code: ERROR_CODES.VALIDATION_ERROR,
      fieldErrors: result.fieldErrors,
      retryable: false,
    });
  }
  if (source === 'query') req.validatedQuery = result.data;
  else req[source] = result.data;
  return next();
};

module.exports = validate;
