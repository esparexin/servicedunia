const About = require('../models/about.model');
const imageService = require('./image.service');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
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
  const payload = { ...data };
  if (Array.isArray(payload.images)) {
    payload.images = normalizeGalleryInput(payload.images);
    payload.image = payload.images[0]?.secure_url || '';
  }
  const about = await About.findOne();
  if (!about) {
    const status = resolveCreateStatus(payload, actor, ABOUT_ALLOWED);
    return await About.create({ ...payload, status });
  }
  assertCanUpdateContent(about, payload, actor, ABOUT_ALLOWED);
  if (Array.isArray(payload.images)) {
    await imageService.cleanupRemovedAssets(about.images, payload.images);
  }
  const updated = await About.findByIdAndUpdate(about._id, payload, { new: true });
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
