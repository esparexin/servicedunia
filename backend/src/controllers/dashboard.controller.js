const dashboardService = require('../services/dashboard.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

/**
 * Get Dashboard Stats
 */
const getDashboard = asyncHandler(async (req, res) => {
    const stats = await dashboardService.getStats();
    return sendSuccess(res, stats);
});

module.exports = {
    getDashboard
};
