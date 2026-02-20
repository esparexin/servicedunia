const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/response');
const Admin = require('../models/admin.model');

/**
 * JWT Authentication Middleware
 */
const protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return sendError(res, 'Not authorized to access this route', 401, req.originalUrl);
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.admin = await Admin.findById(decoded.id);

        if (!req.admin) {
            return sendError(res, 'Admin not found', 401, req.originalUrl);
        }

        next();
    } catch (err) {
        return sendError(res, 'Not authorized to access this route', 401, req.originalUrl);
    }
};

/**
 * Role Authorization Middleware
 */
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.admin || !roles.includes(req.admin.role)) {
            return sendError(res, 'Not authorized to perform this action', 403, req.originalUrl);
        }
        next();
    };
};

module.exports = { protect, authorize };
