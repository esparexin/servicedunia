const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES, publishStoreSchema, storeRecordSchema } = require('@servicedunia/contracts');
const { runInTransaction } = require('../../config/db');
const Storefront = require('../../models/storefront.model');
const { assertCanTransitionStatus, assertPublishableContent } = require('../publication.guard');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { cleanupStaleGalleryAssets } = require('../mediaLifecycle.service');
const { resolveSections, validateMedia, mediaOf } = require('./storefrontReferences');

const record = doc => storeRecordSchema.parse({
  id: String(doc._id), draft: doc.draft, status: doc.status, pending: doc.pending, version: doc.__v,
});
const conflict = () => Object.assign(new Error('Section changed. Reload before continuing.'), { status: 409 });

async function list() {
  return (await Storefront.find().select('-live').sort({ 'draft.order': 1, _id: 1 }).lean()).map(record);
}

async function publicSections({ page, categories }) {
  const now = new Date().toISOString();
  const docs = await Storefront.find({
    status: CONTENT_STATUS.PUBLISHED, 'live.page': page, 'live.visible': true,
    'live.categoryId': { $in: [null, ...categories] },
    $and: [
      { $or: [{ 'live.starts': null }, { 'live.starts': { $lte: now } }] },
      { $or: [{ 'live.ends': null }, { 'live.ends': { $gt: now } }] },
    ],
  }).select('live').sort({ 'live.order': 1, _id: 1 }).lean();
  return resolveSections(docs);
}

async function persist(doc, session) {
  try {
    await doc.save({ session });
  } catch (error) {
    if (error.name === 'VersionError') throw conflict();
    throw error;
  }
}

async function finish(doc, previous) {
  const current = [...mediaOf(doc.draft), ...mediaOf(doc.live)];
  await cleanupStaleGalleryAssets(previous.filter(item => item.public_id.startsWith('servicedunia/quote-storefront/')), current);
  return record(doc);
}

async function save({ id, version, draft }, actor) {
  const doc = id ? await Storefront.findById(id) : new Storefront();
  if (!doc || (doc.__v ?? 0) !== version) throw conflict();
  await validateMedia(draft, actor);
  const previous = mediaOf(doc.draft);
  doc.draft = draft;
  doc.pending = true;
  await persist(doc);
  return finish(doc, previous);
}

async function transition({ id, status, version }, actor) {
  assertCanTransitionStatus(status, actor);
  const doc = await Storefront.findById(id);
  if (!doc || doc.__v !== version) throw conflict();
  const previousStatus = doc.status;
  const previous = mediaOf(doc.live);
  if (status === CONTENT_STATUS.PUBLISHED) {
    const result = publishStoreSchema.safeParse(doc.draft);
    if (!result.success) throw Object.assign(new Error(result.error.issues[0].message), { status: 400 });
    for (const tile of doc.draft.tiles) {
      assertPublishableContent({ title: tile.heading, excerpt: tile.subtitle, description: tile.description });
    }
    await resolveSections([{ _id: id, live: doc.draft }], true);
    doc.live = result.data;
    doc.pending = false;
  } else {
    doc.live = undefined;
    doc.pending = true;
  }
  doc.status = status;
  await runInTransaction(async session => {
    await persist(doc, session);
    await recordPublicationAudit({
      entityType: PUBLICATION_ENTITY_TYPES.STOREFRONT, entityId: id, entityTitle: doc.draft.tiles[0].heading,
      previousStatus, nextStatus: status, actor, session, replacement: status === CONTENT_STATUS.PUBLISHED,
    });
  });
  triggerFrontendRevalidation(['/quote'], { storefront: true });
  return finish(doc, previous);
}

module.exports = { list, publicSections, save, transition };
