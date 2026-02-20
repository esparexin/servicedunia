const Booking = require('../models/booking.model');

/**
 * Create Booking (with 15-min throttle)
 */
const create = async (data) => {
    // 15-minute duplicate check (Per phone + service)
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

    const existing = await Booking.findOne({
        phone: data.phone,
        service: data.service,
        createdAt: { $gte: fifteenMinutesAgo }
    });

    if (existing) {
        throw Object.assign(new Error('A booking for this service was already made recently. Please wait 15 minutes before trying again.'), { status: 400 });
    }

    return await Booking.create(data);
};

/**
 * Get All Bookings (Admin)
 */
const list = async (query = {}) => {
    const { page = 1, limit = 10, status, search } = query;
    const skip = (page - 1) * limit;

    const mongoQuery = {};
    if (status) mongoQuery.status = status;
    if (search) mongoQuery.phone = new RegExp(search, 'i');

    const bookings = await Booking.find(mongoQuery)
        .populate('service', 'title slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit));

    const total = await Booking.countDocuments(mongoQuery);

    return {
        bookings,
        pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            pages: Math.ceil(total / Number(limit))
        }
    };
};

/**
 * Get Single Booking
 */
const get = async (id) => {
    const booking = await Booking.findById(id).populate('service', 'title slug');
    if (!booking) {
        throw Object.assign(new Error('Booking not found'), { status: 404 });
    }
    return booking;
};

/**
 * Update Booking Status
 */
const updateStatus = async (id, status) => {
    const booking = await Booking.findByIdAndUpdate(
        id,
        { status },
        { new: true, runValidators: true }
    );

    if (!booking) {
        throw Object.assign(new Error('Booking not found'), { status: 404 });
    }

    return booking;
};

/**
 * Delete Booking
 */
const deleteBooking = async (id) => {
    const booking = await Booking.findByIdAndDelete(id);
    if (!booking) throw Object.assign(new Error('Booking not found'), { status: 404 });
    return booking;
};

module.exports = {
    create,
    list,
    get,
    updateStatus,
    delete: deleteBooking
};
