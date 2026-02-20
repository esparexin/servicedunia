const mongoose = require('mongoose');

const aboutSchema = new mongoose.Schema(
    {
        description: { type: String, required: true },
        mission: { type: String },
        vision: { type: String },
        serviceArea: { type: String },
        image: { type: String },
        status: { type: String, enum: ['DRAFT', 'PUBLISHED'], default: 'PUBLISHED' }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('About', aboutSchema);
