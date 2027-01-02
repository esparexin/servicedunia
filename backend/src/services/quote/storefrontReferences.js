const {
  CONTENT_STATUS, storeSectionSchema, storeReferenceType, storeOptionsSchema,
} = require('@servicedunia/contracts');
const Service = require('../../models/service.model');
const Storefront = require('../../models/storefront.model');
const Setting = require('../../models/setting.model');
const PendingMedia = require('../../models/pendingMedia.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { getPublishedCategoryContext } = require('./quoteCatalogueFilters');
const { toPublicQuoteProductDto } = require('./quoteDto');
const { loadFormContext, resolveProductForm, buildPublicSpecMetadata } = require('./quoteFormTemplates.service');
const { listPublicQuoteBrands, listPublicQuoteCategories } = require('./quoteCataloguePublic.service');

const invalid = message => Object.assign(new Error(message), { status: 400 });

async function services(ids) {
  const docs = await Service.find({ status: CONTENT_STATUS.PUBLISHED, ...(ids && { _id: { $in: ids } }) })
    .select('title slug category').populate({ path: 'category', select: 'slug', match: { status: CONTENT_STATUS.PUBLISHED } }).lean();
  return docs.filter(doc => doc.category).map(doc => ({
    id: String(doc._id), name: doc.title, slug: doc.category.slug + '/' + doc.slug,
  }));
}

function mediaOf(section) {
  return section?.tiles.flatMap(tile => [tile.desktop, tile.mobile].filter(Boolean)) || [];
}

async function savedImages() {
  const [records, setting] = await Promise.all([
    Storefront.find().select('draft.tiles live.tiles').lean(),
    Setting.findOne().select('heroGallery centerGallery').lean(),
  ]);
  const assets = records.flatMap(row => [...mediaOf(row.draft), ...mediaOf(row.live)]);
  for (const { public_id, secure_url, width, height, alt, order } of [...(setting?.heroGallery || []), ...(setting?.centerGallery || [])]) {
    const parsed = storeOptionsSchema.shape.images.element.safeParse({ public_id, secure_url, width, height, alt, order });
    if (parsed.success) assets.push(parsed.data);
  }
  return [...new Map(assets.map(asset => [asset.public_id, asset])).values()];
}

async function validateMedia(section, actor) {
  const items = mediaOf(section);
  if (!items.length) return;
  const [saved, uploads] = await Promise.all([
    savedImages(),
    PendingMedia.find({ public_id: { $in: items.map(item => item.public_id) }, uploadedBy: String(actor._id || actor.id) }).lean(),
  ]);
  for (const item of items) {
    const original = [...saved, ...uploads].find(image => image.public_id === item.public_id);
    if (!original || original.secure_url !== item.secure_url || original.width !== item.width || original.height !== item.height)
      throw invalid('Choose a saved image or upload a new file.');
  }
}

async function options() {
  const context = await getPublishedCategoryContext();
  const [items, images, categories, brands] = await Promise.all([
    services(), savedImages(), listPublicQuoteCategories(context), listPublicQuoteBrands(context),
  ]);
  return storeOptionsSchema.parse({ services: items, images, categories: categories.items, brands: brands.items });
}

const links = {
  catalogue: () => '/quote?view=all', quotation: () => '/quote/basket',
  products: ref => '/quote/' + ref.slug, categories: ref => '/quote/category/' + ref.slug,
  brands: ref => '/quote?brand=' + encodeURIComponent(ref.slug), services: ref => '/services/' + ref.slug,
};

// Resolve once per reference type, retaining the administrator's ordering.
async function resolveSections(records, strict = false) {
  const ids = { products: new Set(), categories: new Set(), services: new Set(), brands: new Set() };
  for (const { live } of records) {
    if (live.categoryId) ids.categories.add(live.categoryId);
    for (const id of live.references) ids[storeReferenceType(live.template)]?.add(id);
    for (const action of live.tiles.flatMap(tile => tile.actions)) if (action.id) ids[action.target]?.add(action.id);
  }
  const context = ids.products.size || ids.categories.size || ids.brands.size ? await getPublishedCategoryContext() : null;
  const rich = new Set(records.flatMap(({ live }) => live.template === 'specs' ? live.references : []));
  const [products, categories, brands, serviceList, forms] = await Promise.all([
    ids.products.size ? QuoteProduct.find({
      _id: { $in: [...ids.products] }, status: CONTENT_STATUS.PUBLISHED, categoryIds: { $in: context.publishedIds },
    }).lean() : [],
    ids.categories.size && listPublicQuoteCategories(context),
    (ids.brands.size || ids.products.size) && listPublicQuoteBrands(context),
    ids.services.size ? services([...ids.services]) : [],
    rich.size && loadFormContext(),
  ]);
  const index = items => new Map(items.map(item => [item.id, item]));
  const brandMap = index((brands.items || []).map(brand => ({ ...brand, _id: brand.id })));
  const items = await Promise.all(products.map(async doc => {
    const form = rich.has(String(doc._id)) && await resolveProductForm({
      categoryIds: doc.categoryIds.map(String), templateId: doc.templateId, context: forms,
    });
    return toPublicQuoteProductDto(doc, context.categoryMap, brandMap, buildPublicSpecMetadata(form));
  }));
  const lookup = {
    products: index(items), categories: index(categories.items || []),
    brands: index(brands.items || []), services: index(serviceList),
  };
  function resolve(type, id) {
    const item = lookup[type]?.get(id);
    if (strict && !item) throw invalid('A selected ' + type + ' record is unavailable. Update the selection.');
    return item;
  }
  return records.flatMap(({ _id, live }) => {
    const { references, categoryId, visible, tiles, ...layout } = live;
    if (!visible && !strict) return [];
    if (categoryId && !resolve('categories', categoryId)) return [];
    const kind = storeReferenceType(layout.template);
    const items = references.map(id => resolve(kind, id)).filter(Boolean);
    if (kind && !items.length && !strict) return [];
    const resolved = tiles.map(tile => ({
      ...tile, actions: tile.actions.flatMap(action => {
        const ref = action.id && resolve(action.target, action.id);
        return action.id && !ref ? [] : [{ ...action, href: links[action.target](ref) }];
      }),
    })).filter(tile => layout.template !== 'support' || tile.actions.length || strict);
    if (!resolved.length) return [];
    return [storeSectionSchema.parse({
      ...layout, id: String(_id), tiles: resolved, products: [], categories: [], brands: [], ...(kind && { [kind]: items }),
    })];
  });
}

module.exports = { resolveSections, mediaOf, validateMedia, options };
