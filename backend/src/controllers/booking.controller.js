const bookingService = require('../services/booking.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.createBooking = asyncHandler(async (req, res) => {
    const booking = await bookingService.create(req.body);
    return sendSuccess(res, booking, 201);
});

exports.getBookings = asyncHandler(async (req, res) => {
    const result = await bookingService.list(req.query);
    return sendSuccess(res, result);
});

exports.getBooking = asyncHandler(async (req, res) => {
    const booking = await bookingService.get(req.params.id);
    return sendSuccess(res, booking);
});

exports.updateStatus = asyncHandler(async (req, res) => {
    const booking = await bookingService.updateStatus(req.params.id, req.body.status);
    return sendSuccess(res, booking);
});

exports.deleteBooking = asyncHandler(async (req, res) => {
    await bookingService.delete(req.params.id);
    return sendSuccess(res, { message: 'Booking deleted successfully' });
});
