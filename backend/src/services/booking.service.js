const Booking = require('../models/booking.model');
const { APPS, AUDIT_ACTION_TYPES, BOOKING_STATUS } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordAuditEvent } = require('./audit.service');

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
const updateStatus = async (id, status, actor = null) => {
  const existing = await Booking.findById(id);
  if (!existing) {
    throw Object.assign(new Error('Booking not found'), { status: 404 });
  }
  const previousStatus = existing.status;
  existing.status = status;
  const booking = await existing.save();
  await recordAuditEvent(
    {
      actor,
      app: APPS.SERVICEDUNIA,
      action: AUDIT_ACTION_TYPES.INQUIRY_STATUS_UPDATE,
      resourceType: 'Booking',
      resourceId: String(booking._id),
      summary: `Updated inquiry status (${previousStatus} -> ${status})`,
      metadata: { previousStatus, nextStatus: status },
    },
    { strict: false },
  );
  return booking;
};

/**
 * Delete Booking (SUPER_ADMIN only)
 */
const deleteBooking = async (id, actor = null) => {
  const booking = await Booking.findByIdAndDelete(id);
  if (!booking) throw Object.assign(new Error('Booking not found'), { status: 404 });
  await recordAuditEvent(
    {
      actor,
      app: APPS.SERVICEDUNIA,
      action: AUDIT_ACTION_TYPES.INQUIRY_DELETE,
      resourceType: 'Booking',
      resourceId: String(id),
      summary: `Deleted historical inquiry (${booking.status})`,
      metadata: { previousStatus: booking.status },
    },
    { strict: true },
  );
  return booking;
};

module.exports = {
  list,
  get,
  updateStatus,
  delete: deleteBooking,
};
