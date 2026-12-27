const mongoose = require('mongoose');
const { ABOUT_STATUS } = require('../constants');
const { galleryImageSchema } = require('./shared/gallery.schema');

const aboutSchema = new mongoose.Schema(
    {
        description: { type: String, required: true },
        mission: { type: String },
        vision: { type: String },
        serviceArea: { type: String },
        image: { type: String },
        images: { type: [galleryImageSchema], default: [] },
        status: { type: String, enum: Object.values(ABOUT_STATUS), default: ABOUT_STATUS.DRAFT }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('About', aboutSchema);
