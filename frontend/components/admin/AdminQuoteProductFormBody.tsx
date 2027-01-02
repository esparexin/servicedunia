'use client';

import {
  CONTENT_STATUS, MEDIA_TARGETS, QUOTE_PRODUCT_IMAGE_LIMITS, QUOTE_PRODUCT_ROLE,
  formatInrFromPaise, quoteSlugify,
  type AdminQuoteProductDetailResponse, type DeviceBrandDto, type FormTemplateDto,
  type MasterModelDto, type MasterUnitDto, type PricingDiscountType,
  type QuoteCategoryResponse, type QuoteProductRole, type ResolvedProductFieldDto,
} from '@servicedunia/contracts';
import type { QuoteProductEditorValues } from '@/lib/quote-admin-api';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { QuoteProductMetadataFields } from './QuoteProductMetadataFields';
import { QuoteProductNestedPanel } from './QuoteProductNestedPanel';
import { QuoteProductSpecFields } from './QuoteProductSpecFields';

export type ProductEditorValues = QuoteProductEditorValues;

interface AdminQuoteProductFormBodyProps {
  tab: 'details' | 'specs' | 'nested';
  token: string;
  product: AdminQuoteProductDetailResponse | null;
  values: ProductEditorValues;
  canPricingRead?: boolean;
  canPricingWrite?: boolean;
  canWrite?: boolean;
  categories: QuoteCategoryResponse[];
  brands: DeviceBrandDto[];
  templates: FormTemplateDto[];
  units: MasterUnitDto[];
  models: MasterModelDto[];
  resolvedFields?: ResolvedProductFieldDto[];
  autoDeterminedSlugs?: string[];
  allProducts: Array<{ id: string; name: string }>;
  onPatch: (patch: Partial<ProductEditorValues>) => void;
  onNestedUpdated: (next: AdminQuoteProductDetailResponse) => void;
  onError: (msg: string) => void;
}

export function AdminQuoteProductFormBody({
  tab, token, product, values, canPricingRead = true, canPricingWrite = true, canWrite = true, categories, brands, templates, units, models, resolvedFields, autoDeterminedSlugs, allProducts, onPatch, onNestedUpdated, onError,
}: AdminQuoteProductFormBodyProps) {
  return (
    <>
      <div hidden={tab !== 'details'} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput label="Product Name" required value={values.name} onChange={(e) => onPatch({ name: e.target.value, ...(product ? {} : { slug: quoteSlugify(e.target.value) }) })} />
          <FormInput label="URL Slug" required value={values.slug} disabled={Boolean(product && product.status !== CONTENT_STATUS.DRAFT)} onChange={(e) => onPatch({ slug: e.target.value })} />
          <FormSelect
            label="Primary Category"
            value={values.categoryIds[0] || ''}
            onChange={(e) => {
              const primary = e.target.value;
              const extra = values.categoryIds.slice(1).filter((id) => id !== primary);
              onPatch({ categoryIds: primary ? [primary, ...extra] : extra });
            }}
          >
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}{c.status !== CONTENT_STATUS.PUBLISHED ? ` (${c.status})` : ''}
              </option>
            ))}
          </FormSelect>
          <FormSelect label="Brand" value={values.brandId} onChange={(e) => onPatch({ brandId: e.target.value })}>
            <option value="">None (Generic / Unbranded)</option>
            {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </FormSelect>
          <FormSelect label="Product Role" value={values.productRole} onChange={(e) => onPatch({ productRole: e.target.value as QuoteProductRole })}>
            {Object.values(QUOTE_PRODUCT_ROLE).map((role) => <option key={role} value={role}>{role.replaceAll('_', ' ')}</option>)}
          </FormSelect>
          <FormInput label="Model" value={values.model} onChange={(e) => onPatch({ model: e.target.value })} />
          <FormInput label="MPN / Part No" value={values.mpn} onChange={(e) => onPatch({ mpn: e.target.value })} />
        </div>
        {canPricingRead && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <FormInput label="MRP (₹)" type="number" step="0.01" disabled={!canPricingWrite} value={values.mrpRupees} onChange={(e) => onPatch({ mrpRupees: e.target.value })} />
            <FormInput label="Offer Price (₹)" type="number" step="0.01" disabled={!canPricingWrite} value={values.offerRupees} onChange={(e) => onPatch({ offerRupees: e.target.value })} />
            <FormSelect label="Discount" disabled={!canPricingWrite} value={values.discountType} onChange={(e) => onPatch({ discountType: e.target.value as PricingDiscountType })}>
              <option value="none">None</option><option value="fixed">Fixed</option><option value="percentage">Percent</option>
            </FormSelect>
            <FormInput label="Disc. Value" type="number" min="0" disabled={!canPricingWrite || values.discountType === 'none'} value={values.discountValue} onChange={(e) => onPatch({ discountValue: e.target.value })} />
            <FormInput label="Unit" disabled={!canWrite} value={values.unit} onChange={(e) => onPatch({ unit: e.target.value })} />
          </div>
        )}
        {canPricingRead && product?.effectivePricing && (
          <p className="text-xs text-[var(--brand-muted)]">Effective unit price: {formatInrFromPaise(product.effectivePricing.finalUnitPricePaise)}</p>
        )}
        <FormTextarea label="Description" rows={3} value={values.description} onChange={(e) => onPatch({ description: e.target.value })} />
        <QuoteProductMetadataFields values={values} units={units} models={models} onPatch={onPatch} />
        {categories.length > 1 && (
          <fieldset className="rounded-lg border border-[var(--brand-border)] p-2.5 space-y-1.5">
            <legend className="px-1 text-xs font-semibold text-[var(--brand-text)]">Additional Categories</legend>
            <div className="flex flex-wrap gap-2">
              {categories.filter((c) => c.id !== values.categoryIds[0]).map((c) => {
                const checked = values.categoryIds.includes(c.id);
                return (
                  <label key={c.id} className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--brand-border)] px-2 py-1 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const rest = e.target.checked
                          ? [...values.categoryIds, c.id]
                          : values.categoryIds.filter((id) => id !== c.id);
                        onPatch({ categoryIds: Array.from(new Set(rest)) });
                      }}
                      className="h-3.5 w-3.5 rounded border-[var(--brand-border-strong)]"
                    />
                    <span>{c.name}{c.status !== CONTENT_STATUS.PUBLISHED ? ` (${c.status})` : ''}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>

      <div hidden={tab !== 'specs'} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-4">
        <FormSelect label="Form Template Override (Optional)" value={values.templateId} onChange={(e) => onPatch({ templateId: e.target.value })}>
          <option value="">Auto-resolve from category</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </FormSelect>
        <QuoteProductSpecFields
          token={token} categoryIds={values.categoryIds} templateId={values.templateId || null}
          preloadedFields={resolvedFields} autoDeterminedSlugs={autoDeterminedSlugs}
          specifications={values.specifications}
          onChange={(specifications) => onPatch({ specifications })}
        />
        <GalleryManagerField
          label="Product Images"
          token={token}
          target={MEDIA_TARGETS.QUOTE_PRODUCTS}
          images={values.gallery}
          maxItems={QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT}
          filenameHint={values.slug || values.name}
          defaultAlt={values.name}
          onChange={(gallery) => onPatch({ gallery })}
          onError={onError}
        />
      </div>

      {product && tab === 'nested' && <QuoteProductNestedPanel token={token} product={product} allProducts={allProducts} canPricingRead={canPricingRead} canPricingWrite={canPricingWrite} canWrite={canWrite} onUpdated={onNestedUpdated} onError={onError} />}
    </>
  );
}
