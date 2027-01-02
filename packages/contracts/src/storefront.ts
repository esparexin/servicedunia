import { z } from 'zod';
import { galleryImageSchema, objectIdSchema } from './schemas/common.js';
import { publicQuoteProductSchema, publicQuoteBrandListResponseSchema } from './schemas/quote-catalogue.js';
import { quoteCategoryResponseSchema } from './schemas/quote-categories.js';
import { updatePublicationStatusSchema } from './schemas/content.js';

export const storefrontPanels = {
  banners: 'Banners', templates: 'Template Library', products: 'Featured Products',
  categories: 'Featured Categories', brands: 'Featured Brands', promotions: 'Promotional Sections', layouts: 'Page Layouts',
} as const;

export const storefrontTemplates = {
  minimal: ['Premium Minimal', 'banners', 'surface'],
  technology: ['Technology Dark', 'banners', 'ink'],
  vibrant: ['Vibrant Promotion', 'banners', 'primary'],
  split: ['Split Content', 'banners', 'tint'],
  bento: ['Bento Grid', 'banners', 'surface'],
  full: ['Full Image', 'banners', 'ink'],
  carousel: ['Promotional Carousel', 'banners', 'primary'],
  showcase: ['Category Showcase', 'banners', 'tint'],
  premium: ['Premium Product Cards', 'products', 'surface'],
  specs: ['Specification Rich Cards', 'products', 'surface'],
  compact: ['Compact Product Grids', 'products', 'surface'],
  rail: ['Horizontal Product Carousels', 'products', 'surface'],
  categories: ['Category Showcase', 'categories', 'surface'],
  brands: ['Brand Showcase', 'brands', 'surface'],
  cards: ['Promotional Cards', 'promotions', 'tint'],
  support: ['Installation and Accessories Cards', 'promotions', 'surface'],
} as const;
export type StoreTemplate = keyof typeof storefrontTemplates;
export const templateKeys = Object.keys(storefrontTemplates) as [StoreTemplate, ...StoreTemplate[]];
export const storeThemes = ['surface', 'ink', 'primary', 'tint'] as const;
export const storePages = ['discovery', 'category', 'product'] as const;
export const storeTargets = ['products', 'categories', 'brands', 'services', 'catalogue', 'quotation'] as const;
export const storeButtons = ['solid', 'outline', 'rounded'] as const;
const copy = (size: number) => z.string().trim().max(size).regex(/^[^<>]*$/, 'Use plain text');
const actionSchema = z.object({
  label: copy(48), target: z.enum(storeTargets), id: objectIdSchema.optional(), style: z.enum(storeButtons),
}).strict();
const media = galleryImageSchema.required({ public_id: true, width: true, height: true }).strict();
const instant = z.string().datetime().transform(value => new Date(value).toISOString());
const percent = z.number().int().min(0).max(100);
const tile = z.object({
  heading: copy(96), subtitle: copy(100), description: copy(320),
  desktop: media.optional(), mobile: media.optional(), x: percent, y: percent,
  fit: z.enum(['contain', 'cover']), align: z.enum(['left', 'right', 'center']),
  actions: z.array(actionSchema).max(2),
}).strict();
export const storeDraftSchema = z.object({
  template: z.enum(templateKeys), theme: z.enum(storeThemes), page: z.enum(storePages),
  categoryId: objectIdSchema.optional(), order: z.number().int().min(0).max(999),
  visible: z.boolean(), starts: instant.optional(), ends: instant.optional(),
  tiles: z.array(tile).min(1).max(8), references: z.array(objectIdSchema).max(24),
}).strict();
export type StoreDraft = z.infer<typeof storeDraftSchema>;
export type StoreTile = StoreDraft['tiles'][number];
export function storeLimit(template: StoreTemplate) {
  if (template === 'carousel') return 8;
  if (template === 'bento' || template === 'cards' || template === 'support') return 3;
  return 1;
}
export function storeReferenceType(template: StoreTemplate) {
  const kind = storefrontTemplates[template][1];
  if (template === 'showcase') return 'categories';
  return kind === 'banners' || kind === 'promotions' ? null : kind;
}
export const needsReference = (target: typeof storeTargets[number]) => !['catalogue', 'quotation'].includes(target);
export const publishStoreSchema = storeDraftSchema.superRefine((draft, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  const kind = storeReferenceType(draft.template);
  if (!!kind !== !!draft.references.length || new Set(draft.references).size !== draft.references.length)
    fail('Select unique catalogue records for this template');
  if (draft.tiles.length > storeLimit(draft.template)) fail('Too many items for this layout');
  if (draft.page === 'discovery' && draft.categoryId) fail('Discovery cannot be scoped to a category');
  if (draft.starts && draft.ends && Date.parse(draft.starts) >= Date.parse(draft.ends)) fail('End must follow start');
  if (draft.ends && Date.parse(draft.ends) <= Date.now()) fail('This section has expired');
  for (const item of draft.tiles) {
    if (!item.heading) fail('Enter a heading for every item');
    if (storefrontTemplates[draft.template][1] === 'banners' && !item.desktop) fail('Choose a desktop banner image');
    if (item.mobile && !item.desktop) fail('Add a desktop image first');
    for (const image of [item.desktop, item.mobile]) {
      if (image && (image.width > 6 * image.height || image.height > 3 * image.width)) fail('Use an image between 1:3 and 6:1');
    }
    if (draft.template === 'support' && !item.actions.length) fail('Select a support destination');
    for (const action of item.actions) {
      if (!action.label || needsReference(action.target) !== !!action.id) fail('Complete all button labels and destinations');
    }
  }
});
const version = z.number().int().nonnegative();
export const storeSaveSchema = z.object({ draft: storeDraftSchema, id: objectIdSchema.optional(), version }).strict();
export const storeStatusSchema = updatePublicationStatusSchema.extend({ id: objectIdSchema, version }).strict();
export const storeRecordSchema = storeSaveSchema.extend({
  id: objectIdSchema, status: updatePublicationStatusSchema.shape.status, pending: z.boolean(),
});
export type StoreRecord = z.infer<typeof storeRecordSchema>;
export const storeQuerySchema = z.object({
  page: z.enum(storePages), categories: z.string().max(2000).optional()
    .transform(s => s ? s.split(',') : []).pipe(z.array(objectIdSchema)),
}).strict();
export const storeSectionSchema = storeDraftSchema.omit({ references: true, visible: true, categoryId: true }).extend({
  id: objectIdSchema, products: z.array(publicQuoteProductSchema),
  categories: z.array(quoteCategoryResponseSchema), brands: publicQuoteBrandListResponseSchema.shape.items,
  tiles: z.array(tile.extend({ actions: z.array(actionSchema.extend({ href: z.string().regex(/^\/(quote|services)([/?]|$)/) })) })),
});
export type StoreSection = z.infer<typeof storeSectionSchema>;
export const storeOptionsSchema = z.object({
  services: z.array(z.object({ id: objectIdSchema, name: z.string(), slug: z.string() })),
  images: z.array(media),
  categories: storeSectionSchema.shape.categories, brands: storeSectionSchema.shape.brands,
});
export type StoreOptions = z.infer<typeof storeOptionsSchema>;
