const About = require('../models/about.model');

const getAbout = async () => {
    let about = await About.findOne();
    if (!about) {
        about = await About.create({ description: 'Welcome to ServiceDunia' });
    }
    return about;
};

const updateAbout = async (data) => {
    let about = await About.findOne();
    if (!about) {
        return await About.create(data);
    }
    return await About.findByIdAndUpdate(about._id, data, { new: true });
};

module.exports = { getAbout, updateAbout };
