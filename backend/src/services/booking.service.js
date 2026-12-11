const Booking = require('../models/booking.model');
const { BOOKING_STATUS } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');

/**
 * Get All Historical Bookings (Admin)
 */
const list = async (query = {}) => {
  const mongoQuery = {};
  if (typeof query.status === 'string' && Object.values(BOOKING_STATUS).includes(query.status)) {
    mongoQuery.status = query.status;
  }
  const searchText = typeof query.q === 'string' ? query.q.trim() : typeof query.search === 'string' ? query.search.trim() : '';
  if (searchText) {
    const pattern = new RegExp(escapeRegex(searchText), 'i');
    mongoQuery.$or = [{ customerName: pattern }, { phone: pattern }, { message: pattern }];
  }

  const result = await paginateModel(Booking, {
    filter: mongoQuery,
    query,
    populate: { path: 'service', select: 'title slug' },
    allowedSortFields: ['createdAt', 'status', 'customerName'],
  });

  return {
    bookings: result.items,
    pagination: result.pagination,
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
  list,
  get,
  updateStatus,
  delete: deleteBooking,
};
