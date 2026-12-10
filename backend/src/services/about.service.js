const About = require('../models/about.model');
const { ABOUT_STATUS } = require('../constants');

const getAbout = async () => {
  let about = await About.findOne();
  if (!about) {
    about = await About.create({ description: 'Welcome to ServiceDunia' });
  }
  return about;
};

const getPublicAbout = async () => {
  const about = await About.findOne({ status: ABOUT_STATUS.PUBLISHED }).lean();
  return about || null;
};

const updateAbout = async (data) => {
  const about = await About.findOne();
  if (!about) {
    return await About.create(data);
  }
  return await About.findByIdAndUpdate(about._id, data, { new: true });
};

module.exports = { getAbout, getPublicAbout, updateAbout };
