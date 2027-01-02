const crypto = require('node:crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const errorHandler = require('./middlewares/error.middleware');
const { BODY_LIMITS, CMS_BODY_LIMIT_PATHS, buildCorsOptions } = require('./config/security');
const publicRoutes = require('./routes/public.routes');
const adminRoutes = require('./routes/admin.routes');
const { assertRouterRbacCoverage } = require('./middlewares/auth.middleware');
const { sendError } = require('./utils/response');

assertRouterRbacCoverage(adminRoutes, '/api/admin');

const app = express();
app.set('trust proxy', 1);

app.use((req, res, next) => {
  const requestId = crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  return next();
});

// Security Middlewares
app.use(helmet());
app.use(cors(buildCorsOptions()));
app.use(CMS_BODY_LIMIT_PATHS, express.json({ limit: BODY_LIMITS.CMS_CONTENT }));
app.use(express.json({ limit: BODY_LIMITS.DEFAULT }));
app.use(mongoSanitize());

// Routes
app.use('/api/admin', adminRoutes);
app.use('/api/public', publicRoutes);

// 404 Handler
app.use((req, res) => {
  return sendError(res, 'Resource not found', 404, req.originalUrl);
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
