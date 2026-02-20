const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true
        },
        slug: {
            type: String,
            required: true,
            unique: true
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: [true, 'Category is required']
        },
        shortDescription: {
            type: String
        },
        description: {
            type: String
        },
        seoTitle: {
            type: String
        },
        seoDescription: {
            type: String
        },
        price: {
            type: String
        },
        image: {
            public_id: { type: String },
            secure_url: { type: String }
        },
        isPopular: {
            type: Boolean,
            default: false
        },
        isActive: {
            type: Boolean,
            default: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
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
serviceSchema.index({ title: 'text' });
serviceSchema.index({ category: 1 });
serviceSchema.index({ isPopular: 1 });
serviceSchema.index({ isActive: 1 });
// Pre-find middleware to exclude soft-deleted records by default
serviceSchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});

module.exports = mongoose.model('Service', serviceSchema);
