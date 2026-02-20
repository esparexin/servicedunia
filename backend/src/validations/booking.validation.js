const { z } = require('zod');
const { BOOKING_STATUS } = require('../constants');

const createBookingSchema = z.object({
    customerName: z.string().min(1, 'Name is required'),
    phone: z.string().regex(/^[0-9]{10}$/, 'Invalid phone number'),
    service: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid service ID'),
    message: z.string().optional().transform(val => val?.trim().slice(0, 1000)) // Sanitization
});

const updateStatusSchema = z.object({
    status: z.enum(Object.values(BOOKING_STATUS))
});

module.exports = {
    createBookingSchema,
    updateStatusSchema
};
