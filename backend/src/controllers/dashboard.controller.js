const { dashboardStatsDtoSchema } = require('@servicedunia/contracts');
const dashboardService = require('../services/dashboard.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

/**
 * Get Permission-Scoped Dashboard Stats
 */
const getDashboard = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getStats(req.admin);
  return sendSuccess(res, dashboardStatsDtoSchema.parse(stats));
});

module.exports = {
    getDashboard
};
