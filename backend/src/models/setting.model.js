const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
    headerLogo: { type: String, default: '' },
    footerLogo: { type: String, default: '' },
    favicon: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Setting', settingSchema);
