const mongoose = require('mongoose');
const { BOOKING_STATUS, SOURCES } = require('../constants');

const bookingSchema = new mongoose.Schema(
    {
        customerName: {
            type: String,
            required: [true, 'Customer name is required'],
            trim: true
        },
        phone: {
            type: String,
            required: [true, 'Phone is required'],
            trim: true
        },
        service: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Service',
            required: [true, 'Service is required']
        },
        message: {
            type: String
        },
        status: {
            type: String,
            enum: Object.values(BOOKING_STATUS),
            default: BOOKING_STATUS.PENDING
        },
        source: {
            type: String,
            default: SOURCES.WEBSITE
        },
        isDeleted: {
            type: Boolean,
            default: false,
            select: false
        },
        deletedAt: {
            type: Date,
            default: null,
            select: false
        }
    },
    {
        timestamps: true
    }
);

// Indexes
bookingSchema.index({ phone: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ createdAt: -1 });

// Soft delete filter
bookingSchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});

module.exports = mongoose.model('Booking', bookingSchema);
