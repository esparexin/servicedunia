import {
  PRICING_DISCOUNT_TYPES,
  QUOTE_PRODUCT_ROLE,
  formatVerificationSources,
  paiseToRupeeInput,
  parseVerificationSources,
  quoteSlugify,
  rupeesToPaise,
  type AdminQuoteProductDetailResponse,
  type GalleryImageDto,
  type PricingDiscountType,
  type QuoteProductRole,
} from '@servicedunia/contracts';

export interface QuoteProductEditorValues {
  name: string;
  slug: string;
  productRole: QuoteProductRole;
  brandId: string;
  categoryIds: string[];
  templateId: string;
  modelId: string;
  unitId: string;
  compatibleModelIds: string[];
  model: string;
  mpn: string;
  barcode: string;
  gtin: string;
  unit: string;
  description: string;
  featuresText: string;
  verificationSourcesText: string;
  lastVerifiedAt: string;
  mrpRupees: string;
  offerRupees: string;
  discountType: PricingDiscountType;
  discountValue: string;
  specifications: Record<string, unknown>;
  gallery: GalleryImageDto[];
}

export const toInitialQuoteProductValues = (product: AdminQuoteProductDetailResponse | null): QuoteProductEditorValues => ({
  name: product?.name || '',
  slug: product?.slug || '',
  productRole: product?.productRole || QUOTE_PRODUCT_ROLE.MAIN_PRODUCT,
  brandId: product?.brandId || '',
  categoryIds: product?.categories?.map((c) => c.id) ?? [],
  templateId: product?.templateId || '',
  modelId: product?.modelId || '',
  unitId: product?.unitId || '',
  compatibleModelIds: product?.compatibleModelIds ?? [],
  model: product?.model || '',
  mpn: product?.mpn || '',
  barcode: product?.barcode || '',
  gtin: product?.gtin || '',
  unit: product?.unit || 'piece',
  description: product?.description || '',
  featuresText: (product?.features || []).join('\n'),
  verificationSourcesText: formatVerificationSources(product?.verificationSources),
  lastVerifiedAt: product?.lastVerifiedAt ? product.lastVerifiedAt.slice(0, 10) : '',
  mrpRupees: paiseToRupeeInput(product?.mrpPaise || 0, true),
  offerRupees: paiseToRupeeInput(product?.offerPricePaise || 0, true),
  discountType: product?.discountType || PRICING_DISCOUNT_TYPES.NONE,
  discountValue: String(product?.discountValue || 0),
  specifications: product?.specifications || {},
  gallery: (product?.images || []).map((img, idx) => ({
    ...(img.public_id ? { public_id: img.public_id } : {}),
    secure_url: img.url,
    alt: img.altText || '',
    order: idx,
  })),
});

export const buildQuoteProductPayload = (values: QuoteProductEditorValues, includePricing = true) => {
  const features = values.featuresText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const pricing = includePricing
    ? {
        mrpPaise: values.mrpRupees ? rupeesToPaise(values.mrpRupees) : 0,
        offerPricePaise: values.offerRupees ? rupeesToPaise(values.offerRupees) : 0,
        discountType: values.discountType,
        discountValue:
          values.discountType === 'fixed'
            ? rupeesToPaise(values.discountValue || '0')
            : Math.round(Number(values.discountValue || '0')),
      }
    : {};
  return {
    name: values.name.trim(),
    slug: values.slug.trim() || quoteSlugify(values.name),
    productRole: values.productRole,
    brandId: values.brandId || null,
    categoryIds: values.categoryIds,
    templateId: values.templateId || null,
    modelId: values.modelId || null,
    unitId: values.unitId || null,
    compatibleModelIds: values.compatibleModelIds,
    model: values.model.trim() || null,
    mpn: values.mpn.trim() || null,
    barcode: values.barcode.trim() || null,
    gtin: values.gtin.trim() || null,
    unit: values.unit.trim() || 'piece',
    description: values.description.trim() || null,
    features,
    verificationSources: parseVerificationSources(values.verificationSourcesText),
    lastVerifiedAt: values.lastVerifiedAt ? new Date(values.lastVerifiedAt).toISOString() : null,
    ...pricing,
    specifications: values.specifications,
    images: values.gallery.map((g, idx) => ({
      ...(g.public_id?.trim() ? { public_id: g.public_id.trim() } : {}),
      url: g.secure_url,
      altText: g.alt || '',
      sortOrder: idx,
      isPrimary: idx === 0,
      rightsStatus: 'manual_upload' as const,
    })),
  };
};
