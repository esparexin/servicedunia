const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        slug: { type: String, required: true, unique: true },
        content: { type: String, required: true },
        excerpt: { type: String },
        image: { type: String }, // Storing path/url as string to match old frontend logic
        isPublished: { type: Boolean, default: true },
        seoTitle: { type: String },
        seoDescription: { type: String },
        author: { type: String, default: 'ServiceDunia Team' }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Blog', blogSchema);
