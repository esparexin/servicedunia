const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const storefront = require('../services/quote/storefront.service');
const references = require('../services/quote/storefrontReferences');

const respond = load => asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  return sendSuccess(res, await load(req));
});
exports.list = respond(storefront.list);
exports.options = respond(references.options);
exports.save = respond(req => storefront.save(req.body, req.admin));
exports.transition = respond(req => storefront.transition(req.body, req.admin));
exports.publicSections = respond(req => storefront.publicSections(req.validatedQuery));
exports.preview = respond(async req => {
  await references.validateMedia(req.body, req.admin);
  return (await references.resolveSections([{ _id: req.admin._id, live: req.body }], true))[0];
});
