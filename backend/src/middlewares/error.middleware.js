const { ERROR_CODES, statusToErrorCode } = require('@servicedunia/contracts');
const { sendError } = require('../utils/response');

const DB_NETWORK_ERRORS = new Set([
  'MongoNetworkError',
  'MongoServerSelectionError',
  'MongoTimeoutError',
  'MongooseServerSelectionError',
  'MongoNotConnectedError',
  'MongoClientClosedError',
  'MongoTopologyClosedError',
  'MongoWaitQueueTimeoutError',
  'MongoPoolClearedError',
]);

function isDbConnectivityError(err) {
  if (DB_NETWORK_ERRORS.has(err?.name)) return true;
  return err?.name === 'MongooseError' && /buffering timed out/i.test(String(err?.message || ''));
}

function extractMongooseFieldErrors(errors = {}) {
  const fieldErrors = {};
  for (const [key, val] of Object.entries(errors)) {
    if (val?.message) fieldErrors[key] = String(val.message);
  }
  return fieldErrors;
}

function logServerError(err, req, status) {
  const reqId = req?.requestId || '-';
  const method = req?.method || 'UNKNOWN';
  const url = req?.originalUrl || '-';
  const detail = status >= 500 ? err.stack || err.message : err.message;
  console.error(`[Error] requestId=${reqId} method=${method} path=${url} status=${status} detail=${detail}`);
}

/**
 * Centralized Error Handler Middleware (sanitizes 5xx details and normalizes domain errors)
 */
const errorHandler = (err, req, res, _next) => {
  const rawStatus = Number(err?.status || err?.statusCode || 500);

  if (err?.type === 'entity.too.large') {
    return sendError(res, 'Request payload exceeds the maximum allowed size', 413, req.originalUrl, {
      code: ERROR_CODES.PAYLOAD_TOO_LARGE,
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 'Invalid JSON request body', 400, req.originalUrl, {
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  }

  if (err?.name === 'MulterError') {
    const isTooLarge = err.code === 'LIMIT_FILE_SIZE';
    return sendError(
      res,
      isTooLarge ? 'Uploaded file exceeds 5MB maximum limit' : 'Invalid file upload request',
      isTooLarge ? 413 : 400,
      req.originalUrl,
      { code: isTooLarge ? ERROR_CODES.PAYLOAD_TOO_LARGE : ERROR_CODES.VALIDATION_ERROR },
    );
  }

  if (err?.name === 'ValidationError') {
    const fieldErrors = extractMongooseFieldErrors(err.errors);
    const msg = Object.values(fieldErrors).join(', ') || 'Validation failed';
    return sendError(res, msg, 400, req.originalUrl, {
      code: ERROR_CODES.VALIDATION_ERROR,
      fieldErrors,
    });
  }

  if (err?.code === 11000) {
    const fieldErrors = {};
    for (const key of Object.keys(err.keyPattern || {})) {
      fieldErrors[key] =
        key === 'slug'
          ? 'This URL slug is already in use. Choose a unique title or name.'
          : 'This value is already in use';
    }
    return sendError(res, 'A record with these details already exists', 409, req.originalUrl, {
      code: ERROR_CODES.CONFLICT,
      fieldErrors,
    });
  }

  if (err?.name === 'VersionError') {
    return sendError(
      res,
      'This record was updated by another session. Refresh and try again.',
      409,
      req.originalUrl,
      { code: ERROR_CODES.CONFLICT },
    );
  }

  if (err?.name === 'CastError') {
    return sendError(res, 'Requested resource not found', 404, req.originalUrl, {
      code: ERROR_CODES.NOT_FOUND,
    });
  }

  if (isDbConnectivityError(err)) {
    logServerError(err, req, 503);
    return sendError(res, 'Database service is temporarily unavailable. Please try again shortly.', 503, req.originalUrl, {
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
      retryable: true,
    });
  }

  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
  logServerError(err, req, status);

  if (status >= 500) {
    const code = err?.code && ERROR_CODES[err.code] ? err.code : statusToErrorCode(status);
    const safeMessage =
      status === 502
        ? 'An external service provider is temporarily unavailable. Please try again.'
        : status === 503
          ? 'Service is temporarily unavailable. Please try again shortly.'
          : status === 504
            ? 'Upstream service timed out. Please try again.'
            : 'An unexpected server error occurred. Please try again later.';
    return sendError(res, safeMessage, status, req.originalUrl, { code, retryable: true });
  }

  return sendError(res, err?.message || 'Request failed', status, req.originalUrl, {
    code: err?.code || statusToErrorCode(status),
    fieldErrors: err?.fieldErrors,
  });
};

module.exports = errorHandler;
