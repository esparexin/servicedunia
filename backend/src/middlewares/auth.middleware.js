const jwt = require('jsonwebtoken');
const { ERROR_CODES } = require('@servicedunia/contracts');
const { sendError } = require('../utils/response');
const { getJwtConfig } = require('../config/security');
const Admin = require('../models/admin.model');

/**
 * JWT Authentication Middleware
 */
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return sendError(res, 'Not authorized to access this route', 401, req.originalUrl, {
      code: ERROR_CODES.UNAUTHORIZED,
    });
  }

  try {
    const { secret } = getJwtConfig();
    const decoded = jwt.verify(token, secret);
    req.admin = await Admin.findById(decoded.id);

    if (!req.admin) {
      return sendError(res, 'Admin not found', 401, req.originalUrl, {
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }

    if (req.admin.isActive === false) {
      return sendError(res, 'Admin account is inactive', 403, req.originalUrl, {
        code: ERROR_CODES.FORBIDDEN,
      });
    }

    const currentTokenVersion = Number.isInteger(req.admin.tokenVersion) ? req.admin.tokenVersion : 0;
    if (typeof decoded.tv !== 'number' || decoded.tv !== currentTokenVersion) {
      return sendError(res, 'Your session has been revoked. Sign in again to continue.', 401, req.originalUrl, {
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }

    return next();
  } catch (err) {
    const expired = err?.name === 'TokenExpiredError';
    return sendError(
      res,
      expired ? 'Your session has expired. Sign in again to continue.' : 'Not authorized to access this route',
      401,
      req.originalUrl,
      { code: ERROR_CODES.UNAUTHORIZED },
    );
  }
};

/**
 * Role Authorization Middleware
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.admin || req.admin.isActive === false || !roles.includes(req.admin.role)) {
      return sendError(res, 'Not authorized to perform this action', 403, req.originalUrl, {
        code: ERROR_CODES.FORBIDDEN,
      });
    }
    return next();
  };
};

module.exports = { protect, authorize };
