import {
  PRICING_DISCOUNT_TYPES,
  QUOTE_PRODUCT_ROLE,
  paiseToRupeeInput,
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
  model: string;
  mpn: string;
  unit: string;
  description: string;
  mrpRupees: string;
  offerRupees: string;
  discountType: PricingDiscountType;
  discountValue: string;
  specifications: Record<string, unknown>;
  gallery: GalleryImageDto[];
}

export const toInitialQuoteProductValues = (product: AdminQuoteProductDetailResponse | null): QuoteProductEditorValues => ({
  name: product?.name || '', slug: product?.slug || '', productRole: product?.productRole || QUOTE_PRODUCT_ROLE.MAIN_PRODUCT, brandId: product?.brandId || '',
  categoryIds: product?.categories?.map((c) => c.id) ?? [],
  templateId: product?.templateId || '', model: product?.model || '', mpn: product?.mpn || '', unit: product?.unit || 'piece',
  description: product?.description || '', mrpRupees: paiseToRupeeInput(product?.mrpPaise || 0, true), offerRupees: paiseToRupeeInput(product?.offerPricePaise || 0, true),
  discountType: product?.discountType || PRICING_DISCOUNT_TYPES.NONE, discountValue: String(product?.discountValue || 0),
  specifications: product?.specifications || {},
  gallery: (product?.images || []).map((img, idx) => ({
    ...(img.public_id ? { public_id: img.public_id } : {}),
    secure_url: img.url,
    alt: img.altText || '',
    order: idx,
  })),
});

export const buildQuoteProductPayload = (values: QuoteProductEditorValues) => ({
  name: values.name.trim(), slug: values.slug.trim() || quoteSlugify(values.name), productRole: values.productRole,
  brandId: values.brandId || null, categoryIds: values.categoryIds, templateId: values.templateId || null,
  model: values.model.trim() || null, mpn: values.mpn.trim() || null, unit: values.unit.trim() || 'piece', description: values.description.trim() || null,
  mrpPaise: values.mrpRupees ? rupeesToPaise(values.mrpRupees) : 0, offerPricePaise: values.offerRupees ? rupeesToPaise(values.offerRupees) : 0,
  discountType: values.discountType,
  discountValue: values.discountType === 'fixed' ? rupeesToPaise(values.discountValue || '0') : Math.round(Number(values.discountValue || '0')),
  specifications: values.specifications,
  images: values.gallery.map((g, idx) => ({
    ...(g.public_id?.trim() ? { public_id: g.public_id.trim() } : {}),
    url: g.secure_url,
    altText: g.alt || '',
    sortOrder: idx,
    isPrimary: idx === 0,
    rightsStatus: 'manual_upload' as const,
  })),
});
