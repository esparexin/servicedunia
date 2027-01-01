'use client';

import {
  CONTENT_STATUS,
  MEDIA_TARGETS,
  QUOTE_PRODUCT_IMAGE_LIMITS,
  formatInrFromPaise,
  quoteSlugify,
  type AdminQuoteProductDetailResponse,
  type DeviceBrandDto,
  type FormTemplateDto,
  type GalleryImageDto,
  type PricingDiscountType,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { QuoteProductNestedPanel } from './QuoteProductNestedPanel';
import { QuoteProductSpecFields } from './QuoteProductSpecFields';

export interface ProductEditorValues {
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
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

interface AdminQuoteProductFormBodyProps {
  tab: 'details' | 'specs' | 'nested';
  token: string;
  product: AdminQuoteProductDetailResponse | null;
  values: ProductEditorValues;
  categories: QuoteCategoryResponse[];
  brands: DeviceBrandDto[];
  templates: FormTemplateDto[];
  allProducts: Array<{ id: string; name: string }>;
  onPatch: (patch: Partial<ProductEditorValues>) => void;
  onNestedUpdated: (next: AdminQuoteProductDetailResponse) => void;
  onError: (msg: string) => void;
}

export function AdminQuoteProductFormBody({
  tab, token, product, values, categories, brands, templates, allProducts, onPatch, onNestedUpdated, onError,
}: AdminQuoteProductFormBodyProps) {
  return (
    <>
      <div hidden={tab !== 'details'} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput label="Product Name" required value={values.name} onChange={(e) => onPatch({ name: e.target.value, ...(product ? {} : { slug: quoteSlugify(e.target.value) }) })} />
          <FormInput label="URL Slug" required value={values.slug} disabled={Boolean(product && product.status !== CONTENT_STATUS.DRAFT)} onChange={(e) => onPatch({ slug: e.target.value })} />
          <FormSelect label="Category" value={values.categoryId} onChange={(e) => onPatch({ categoryId: e.target.value })}>
            <option value="">None</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </FormSelect>
          <FormSelect label="Brand" value={values.brandId} onChange={(e) => onPatch({ brandId: e.target.value })}>
            <option value="">None</option>
            {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </FormSelect>
          <FormInput label="Model" value={values.model} onChange={(e) => onPatch({ model: e.target.value })} />
          <FormInput label="MPN / Part No" value={values.mpn} onChange={(e) => onPatch({ mpn: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <FormInput label="MRP (₹)" type="number" step="0.01" value={values.mrpRupees} onChange={(e) => onPatch({ mrpRupees: e.target.value })} />
          <FormInput label="Offer Price (₹)" type="number" step="0.01" value={values.offerRupees} onChange={(e) => onPatch({ offerRupees: e.target.value })} />
          <FormSelect label="Discount" value={values.discountType} onChange={(e) => onPatch({ discountType: e.target.value as PricingDiscountType })}>
            <option value="none">None</option><option value="fixed">Fixed</option><option value="percentage">Percent</option>
          </FormSelect>
          <FormInput label="Disc. Value" type="number" min="0" disabled={values.discountType === 'none'} value={values.discountValue} onChange={(e) => onPatch({ discountValue: e.target.value })} />
          <FormInput label="Unit" value={values.unit} onChange={(e) => onPatch({ unit: e.target.value })} />
        </div>
        {product && <p className="text-xs text-[var(--brand-muted)]">Effective unit price: {formatInrFromPaise(product.effectivePricing.finalUnitPricePaise)}</p>}
        <FormTextarea label="Description" rows={3} value={values.description} onChange={(e) => onPatch({ description: e.target.value })} />
      </div>

      <div hidden={tab !== 'specs'} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-4">
        <FormSelect label="Form Template Override (Optional)" value={values.templateId} onChange={(e) => onPatch({ templateId: e.target.value })}>
          <option value="">Auto-resolve from category</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </FormSelect>
        <QuoteProductSpecFields token={token} categoryIds={values.categoryId ? [values.categoryId] : []} templateId={values.templateId || null} specifications={values.specifications} onChange={(specifications) => onPatch({ specifications })} />
        <GalleryManagerField label="Product Images" token={token} target={MEDIA_TARGETS.QUOTE_PRODUCTS} images={values.gallery} maxItems={QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} filenameHint={values.slug || values.name} defaultAlt={values.name} onChange={(gallery) => onPatch({ gallery })} onError={onError} />
      </div>

      {product && tab === 'nested' && <QuoteProductNestedPanel token={token} product={product} allProducts={allProducts} onUpdated={onNestedUpdated} onError={onError} />}
    </>
  );
}
