const jwt = require('jsonwebtoken');
const { APPS, AUDIT_ACTION_TYPES, AUDIT_OUTCOMES, ERROR_CODES, hasAnyPermission } = require('@servicedunia/contracts');
const { sendError } = require('../utils/response');
const { getJwtConfig } = require('../config/security');
const Admin = require('../models/admin.model');
const { recordAuditEvent } = require('../services/audit.service');

function inferAppFromPath(originalUrl = '') {
  if (originalUrl.includes('/quote') || originalUrl.includes('/quotations')) return APPS.QUOTE;
  if (originalUrl.includes('/job-sheets') || originalUrl.includes('/customers') || originalUrl.includes('/devices') || originalUrl.includes('/desk') || originalUrl.includes('/models')) return APPS.DESK;
  if (originalUrl.includes('/users') || originalUrl.includes('/roles') || originalUrl.includes('/audit-logs') || originalUrl.includes('/settings') || originalUrl.includes('/brands')) return APPS.ADMIN;
  return APPS.SERVICEDUNIA;
}

function logDeniedAccess(req, reason) {
  void recordAuditEvent(
    {
      actor: req.admin || null,
      app: inferAppFromPath(req.originalUrl),
      action: AUDIT_ACTION_TYPES.AUTH_DENIED,
      resourceType: 'Endpoint',
      resourceId: req.originalUrl || req.path || '',
      summary: `Denied ${req.method} ${req.originalUrl || req.path}: ${reason}`,
      outcome: AUDIT_OUTCOMES.DENIED,
      requestId: req.requestId,
    },
    { strict: false },
  );
}

/** JWT Authentication Middleware */
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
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
      return sendError(res, 'Admin not found', 401, req.originalUrl, { code: ERROR_CODES.UNAUTHORIZED });
    }
    if (req.admin.isActive === false) {
      return sendError(res, 'Admin account is inactive', 403, req.originalUrl, { code: ERROR_CODES.FORBIDDEN });
    }
    const currentTokenVersion = Number.isInteger(req.admin.tokenVersion) ? req.admin.tokenVersion : 0;
    if (typeof decoded.tv !== 'number' || decoded.tv !== currentTokenVersion) {
      return sendError(res, 'Your session has been revoked. Sign in again to continue.', 401, req.originalUrl, {
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    req._rbacProtected = true;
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

/** Role Authorization Middleware */
const authorize = (...roles) => {
  const middleware = (req, res, next) => {
    if (!req.admin || req.admin.isActive === false || !roles.includes(req.admin.role)) {
      logDeniedAccess(req, `Required role ${roles.join(' or ')}`);
      return sendError(res, 'Not authorized to perform this action', 403, req.originalUrl, {
        code: ERROR_CODES.FORBIDDEN,
      });
    }
    req._rbacEvaluated = true;
    return next();
  };
  middleware.isRbacGuard = true;
  middleware.requiredRoles = roles;
  return middleware;
};

/** Deny-by-default Granular Permission Middleware */
const requirePermission = (...permissions) => {
  const middleware = (req, res, next) => {
    if (!req.admin || req.admin.isActive === false || !hasAnyPermission(req.admin, permissions)) {
      logDeniedAccess(req, `Missing permission [${permissions.join(', ')}]`);
      return sendError(res, 'Not authorized to perform this action', 403, req.originalUrl, {
        code: ERROR_CODES.FORBIDDEN,
      });
    }
    req._rbacEvaluated = true;
    return next();
  };
  middleware.isRbacGuard = true;
  middleware.requiredPermissions = permissions;
  return middleware;
};

/** Explicit marker for self-session endpoints (/logout, /profile) that require auth only */
const allowAuthenticatedStaff = () => {
  const middleware = (req, res, next) => {
    if (!req.admin || req.admin.isActive === false) {
      return sendError(res, 'Not authorized to access this route', 401, req.originalUrl, {
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    req._rbacEvaluated = true;
    return next();
  };
  middleware.isRbacGuard = true;
  return middleware;
};

/** Runtime defense-in-depth fallback rejecting any route that skipped explicit RBAC declaration */
const denyUndeclaredAccess = (req, res, next) => {
  if (!req._rbacEvaluated) {
    logDeniedAccess(req, 'Route missing explicit RBAC permission declaration');
    return sendError(res, 'Not authorized to perform this action', 403, req.originalUrl, {
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  return next();
};

function collectUnprotectedAdminRoutes(router, prefix = '/api/admin', exemptPaths = new Set(['/api/admin/login'])) {
  const violations = [];
  const stack = router?.stack || [];
  for (const layer of stack) {
    if (layer.route) {
      const fullPath = `${prefix}${layer.route.path === '/' ? '' : layer.route.path}`;
      if (exemptPaths.has(fullPath)) continue;
      const hasGuard = (layer.route.stack || []).some((sub) => sub.handle?.isRbacGuard === true);
      if (!hasGuard) {
        const methods = Object.keys(layer.route.methods || {}).map((m) => m.toUpperCase()).join(',');
        violations.push(`${methods} ${fullPath}`);
      }
    } else if (layer.name === 'router' && layer.handle?.stack) {
      const src = String(layer.regexp?.source || '');
      const match = src.match(/^\^\\\/([a-z0-9/_-]+?)(?:\\\/\?)?\(\?=\\\/\|\$\)/i);
      const subPrefix = match ? `${prefix}/${match[1].replace(/\\\//g, '/')}` : prefix;
      violations.push(...collectUnprotectedAdminRoutes(layer.handle, subPrefix, exemptPaths));
    }
  }
  return violations;
}

function assertRouterRbacCoverage(router, prefix = '/api/admin') {
  const missing = collectUnprotectedAdminRoutes(router, prefix);
  if (missing.length > 0) {
    throw new Error(`Deny-by-default RBAC violation: unprotected admin routes: ${missing.join(', ')}`);
  }
}

module.exports = {
  protect,
  authorize,
  requirePermission,
  allowAuthenticatedStaff,
  denyUndeclaredAccess,
  collectUnprotectedAdminRoutes,
  assertRouterRbacCoverage,
};
