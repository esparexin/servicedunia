const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            unique: true,
            trim: true
        },
        slug: {
            type: String,
            required: true,
            unique: true
        },
        description: {
            type: String
        },
        icon: {
            type: String // Emoji or icon name
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

// Pre-find middleware for soft-delete if we had it, but keeping it simple for now
module.exports = mongoose.model('Category', categorySchema);
