const bookingService = require('../services/booking.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapBookingDto, mapBookingsListDto } = require('../mappers/operations.mapper');

exports.getBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.list(req.query);
  return sendSuccess(res, mapBookingsListDto(result));
});

exports.getBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.get(req.params.id);
  return sendSuccess(res, mapBookingDto(booking));
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const booking = await bookingService.updateStatus(req.params.id, req.body.status, req.admin);
  return sendSuccess(res, mapBookingDto(booking));
});

exports.deleteBooking = asyncHandler(async (req, res) => {
  await bookingService.delete(req.params.id, req.admin);
  return sendSuccess(res, { message: 'Booking deleted successfully' });
});
