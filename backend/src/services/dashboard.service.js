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

const getStats = async () => {
  const [
    totalServices,
    totalBookings,
    pendingBookings,
    completedBookings,
    totalBlogs,
    monthlyStats,
    totalCustomers,
    totalJobSheets,
    pendingApprovals,
    activeRepairs,
  ] = await Promise.all([
    Service.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: BOOKING_STATUS.PENDING }),
    Booking.countDocuments({ status: BOOKING_STATUS.COMPLETED }),
    Blog.countDocuments(),
    Booking.aggregate([
      { $group: { _id: { $month: '$createdAt' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Customer.countDocuments(),
    JobSheet.countDocuments(),
    RepairApprovalRequest.countDocuments({ status: APPROVAL_STATUS.PENDING, actionable: true }),
    JobSheet.countDocuments({ lifecycleStatus: { $in: ACTIVE_REPAIR_STATES } }),
  ]);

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
    totalCustomers,
    totalJobSheets,
    pendingApprovals,
    activeRepairs,
    systemStatus: 'healthy',
  };
};

module.exports = { getStats };
