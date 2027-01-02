const { healthDtoSchema } = require('@servicedunia/contracts');
const { getDbReadiness } = require('../config/db');
const { sendSuccess } = require('../utils/response');

/**
 * Public Readiness / Health Check (never exposes sensitive DB details)
 */
const getHealth = (_req, res) => {
  const { ready } = getDbReadiness();
  const statusCode = ready ? 200 : 503;
  return sendSuccess(
    res,
    healthDtoSchema.parse({
      status: ready ? 'ok' : 'degraded',
      ready,
      uptimeSeconds: Math.floor(process.uptime()),
    }),
    statusCode,
  );
};

module.exports = {
  getHealth,
};
