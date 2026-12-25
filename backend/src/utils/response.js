const { apiErrorSchema, isRetryableErrorCode, statusToErrorCode } = require('@servicedunia/contracts');

/**
 * Global Success Response Factory
 */
const sendSuccess = (res, data, status = 200, path = '') => {
  return res.status(status).json({
    success: true,
    data,
    path: path || res.req?.originalUrl || '',
    status,
  });
};

/**
 * Global Error Response Factory (normalized against @servicedunia/contracts)
 */
const sendError = (res, message, status = 400, path = '', meta = {}) => {
  const code = meta.code || statusToErrorCode(status);
  const requestId = meta.requestId || res.req?.requestId || undefined;
  const retryable = typeof meta.retryable === 'boolean' ? meta.retryable : isRetryableErrorCode(code);
  const payload = {
    success: false,
    error: String(message || 'Request failed'),
    code,
    path: path || res.req?.originalUrl || '',
    status,
    retryable,
    ...(meta.fieldErrors && Object.keys(meta.fieldErrors).length > 0 ? { fieldErrors: meta.fieldErrors } : {}),
    ...(requestId ? { requestId } : {}),
  };

  if (process.env.NODE_ENV !== 'production') {
    const parsed = apiErrorSchema.safeParse(payload);
    if (!parsed.success) {
      console.warn('[ContractWarning] Error payload failed apiErrorSchema validation');
    }
  }

  return res.status(status).json(payload);
};

module.exports = {
  sendSuccess,
  sendError,
};
