const { PERMISSIONS, hasPermission } = require('@servicedunia/contracts');
const Service = require('../models/service.model');
const Booking = require('../models/booking.model');
const Blog = require('../models/blog.model');
const Customer = require('../models/customer.model');
const JobSheet = require('../models/jobSheet.model');
const RepairApprovalRequest = require('../models/repairApprovalRequest.model');
const { BOOKING_STATUS, APPROVAL_STATUS, JOB_SHEET_STATUS } = require('../constants');

const ACTIVE_REPAIR_STATES = [
  JOB_SHEET_STATUS.RECEIVED,
  JOB_SHEET_STATUS.DIAGNOSIS,
  JOB_SHEET_STATUS.AWAITING_APPROVAL,
  JOB_SHEET_STATUS.APPROVED,
  JOB_SHEET_STATUS.IN_REPAIR,
  JOB_SHEET_STATUS.TESTING,
  JOB_SHEET_STATUS.COMPLETED,
  JOB_SHEET_STATUS.READY_FOR_DELIVERY,
];

const getStats = async (actor = null) => {
  const canCms = !actor || hasPermission(actor, PERMISSIONS.CMS_OVERVIEW_READ);
  const canDesk = !actor || hasPermission(actor, PERMISSIONS.DESK_OVERVIEW_READ);

  const [cmsCounts, deskCounts] = await Promise.all([
    canCms
      ? Promise.all([
          Service.countDocuments(),
          Booking.countDocuments(),
          Booking.countDocuments({ status: BOOKING_STATUS.PENDING }),
          Booking.countDocuments({ status: BOOKING_STATUS.COMPLETED }),
          Blog.countDocuments(),
          Booking.aggregate([
            { $group: { _id: { $month: '$createdAt' }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ]),
        ])
      : Promise.resolve([0, 0, 0, 0, 0, []]),
    canDesk
      ? Promise.all([
          Customer.countDocuments(),
          JobSheet.countDocuments(),
          RepairApprovalRequest.countDocuments({ status: APPROVAL_STATUS.PENDING, actionable: true }),
          JobSheet.countDocuments({ lifecycleStatus: { $in: ACTIVE_REPAIR_STATES } }),
        ])
      : Promise.resolve(null),
  ]);

  const [totalServices, totalBookings, pendingBookings, completedBookings, totalBlogs, monthlyStats] = cmsCounts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyBookingsChart = monthlyStats.map((item) => ({
    month: months[item._id - 1],
    count: item.count,
  }));

  return {
    totalServices,
    totalInquiries: totalBookings,
    pendingInquiries: pendingBookings,
    completedBookings,
    monthlyBookingsChart,
    totalBlogs,
    ...(deskCounts
      ? {
          totalCustomers: deskCounts[0],
          totalJobSheets: deskCounts[1],
          pendingApprovals: deskCounts[2],
          activeRepairs: deskCounts[3],
        }
      : {}),
    systemStatus: 'healthy',
  };
};

module.exports = { getStats };
