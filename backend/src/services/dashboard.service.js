const Service = require('../models/service.model');
const Booking = require('../models/booking.model');
const Blog = require('../models/blog.model');
const { BOOKING_STATUS } = require('../constants');

/**
 * Get Dashboard Analytics
 */
const getStats = async () => {
    const [
        totalServices,
        totalBookings,
        pendingBookings,
        completedBookings,
        totalBlogs,
        monthlyStats
    ] = await Promise.all([
        Service.countDocuments(),
        Booking.countDocuments(),
        Booking.countDocuments({ status: BOOKING_STATUS.PENDING }),
        Booking.countDocuments({ status: BOOKING_STATUS.COMPLETED }),
        Blog.countDocuments(),
        Booking.aggregate([
            {
                $group: {
                    _id: { $month: "$createdAt" },
                    count: { $sum: 1 }
                }
            },
            { $sort: { "_id": 1 } }
        ])
    ]);

    // Format monthly stats for chart
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyBookingsChart = monthlyStats.map(item => ({
        month: months[item._id - 1],
        count: item.count
    }));

    return {
        totalServices,
        totalInquiries: totalBookings, // Frontend expects totalInquiries
        pendingInquiries: pendingBookings, // Frontend expects pendingInquiries
        completedBookings,
        monthlyBookingsChart,
        totalBlogs,
        systemStatus: 'healthy'
    };
};

module.exports = {
    getStats
};
