const About = require('../models/about.model');
const { ABOUT_STATUS } = require('../constants');
const {
  assertCanTransitionStatus,
  assertCanUpdateContent,
  resolveCreateStatus,
} = require('./publication.guard');
const { triggerFrontendRevalidation } = require('./revalidation.service');

const ABOUT_ALLOWED = Object.values(ABOUT_STATUS);

const getAbout = async () => {
  let about = await About.findOne();
  if (!about) {
    about = await About.create({ description: 'Welcome to ServiceDunia', status: ABOUT_STATUS.DRAFT });
  }
  return about;
};

const getPublicAbout = async () => {
  const about = await About.findOne({ status: ABOUT_STATUS.PUBLISHED }).lean();
  return about || null;
};

const updateAbout = async (data, actor) => {
  const about = await About.findOne();
  if (!about) {
    const status = resolveCreateStatus(data, actor, ABOUT_ALLOWED);
    return await About.create({ ...data, status });
  }
  assertCanUpdateContent(about, data, actor, ABOUT_ALLOWED);
  const updated = await About.findByIdAndUpdate(about._id, data, { new: true });
  triggerFrontendRevalidation(['/about']);
  return updated;
};

const updateAboutStatus = async (status, actor) => {
  const nextStatus = assertCanTransitionStatus(status, actor, ABOUT_ALLOWED);
  let about = await About.findOne();
  if (!about) {
    about = await About.create({ description: 'Welcome to ServiceDunia', status: nextStatus });
    triggerFrontendRevalidation(['/about']);
    return about;
  }
  about.status = nextStatus;
  await about.save();
  triggerFrontendRevalidation(['/about']);
  return about;
};

module.exports = { getAbout, getPublicAbout, updateAbout, updateAboutStatus };
