'use client';

import { useState, type FormEvent } from 'react';
import { CONTENT_STATUS, MEDIA_TARGETS, PRICING_DISCOUNT_TYPES, QUOTE_PRODUCT_IMAGE_LIMITS, formatInrFromPaise, paiseToRupeeInput, quoteSlugify, rupeesToPaise, type AdminQuoteProductDetailResponse, type DeviceBrandDto, type FormTemplateDto, type GalleryImageDto, type PricingDiscountType, type QuoteCategoryResponse } from '@servicedunia/contracts';
import { createAdminQuoteProduct, updateAdminQuoteProduct } from '@/lib/quote-admin-api';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav } from '@/components/ui/Tabs';
import { QuoteProductNestedPanel } from './QuoteProductNestedPanel';
import { QuoteProductSpecFields } from './QuoteProductSpecFields';

type ProductModalTab = 'details' | 'specs' | 'nested';

export function AdminQuoteProductModal({
  open, token, product, categories, brands, templates, allProducts, onClose, onSaved,
}: {
  open: boolean;
  token: string;
  product: AdminQuoteProductDetailResponse | null;
  categories: QuoteCategoryResponse[];
  brands: DeviceBrandDto[];
  templates: FormTemplateDto[];
  allProducts: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [tab, setTab] = useState<ProductModalTab>('details');
  const [name, setName] = useState(() => product?.name || '');
  const [slug, setSlug] = useState(() => product?.slug || '');
  const [brandId, setBrandId] = useState(() => product?.brandId || '');
  const [categoryId, setCategoryId] = useState(() => product?.categories[0]?.id || '');
  const [templateId, setTemplateId] = useState(() => product?.templateId || '');
  const [model, setModel] = useState(() => product?.model || '');
  const [mpn, setMpn] = useState(() => product?.mpn || '');
  const [unit, setUnit] = useState(() => product?.unit || 'piece');
  const [description, setDescription] = useState(() => product?.description || '');
  const [mrpRupees, setMrpRupees] = useState(() => paiseToRupeeInput(product?.mrpPaise || 0, true));
  const [offerRupees, setOfferRupees] = useState(() => paiseToRupeeInput(product?.offerPricePaise || 0, true));
  const [discountType, setDiscountType] = useState<PricingDiscountType>(() => product?.discountType || PRICING_DISCOUNT_TYPES.NONE);
  const [discountValue, setDiscountValue] = useState(() => String(product?.discountValue || 0));
  const [specifications, setSpecifications] = useState<Record<string, unknown>>(() => product?.specifications || {});
  const [gallery, setGallery] = useState<GalleryImageDto[]>(() =>
    (product?.images || []).map((img, idx) => ({ secure_url: img.url, public_id: '', alt: img.altText || '', order: idx })),
  );
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useUnsavedChangesGuard(dirty);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || quoteSlugify(name),
        brandId: brandId || null,
        categoryIds: categoryId ? [categoryId] : [],
        templateId: templateId || null,
        model: model.trim() || null,
        mpn: mpn.trim() || null,
        unit: unit.trim() || 'piece',
        description: description.trim() || null,
        mrpPaise: mrpRupees ? rupeesToPaise(mrpRupees) : 0,
        offerPricePaise: offerRupees ? rupeesToPaise(offerRupees) : 0,
        discountType,
        discountValue: discountType === 'fixed' ? rupeesToPaise(discountValue || '0') : Math.round(Number(discountValue || '0')),
        specifications,
        images: gallery.map((g, idx) => ({ url: g.secure_url, altText: g.alt || '', sortOrder: idx, isPrimary: idx === 0, rightsStatus: 'manual_upload' as const })),
      };
      if (product) await updateAdminQuoteProduct(token, product.id, payload);
      else await createAdminQuoteProduct(token, { ...payload, status: CONTENT_STATUS.DRAFT, variants: [] });
      setDirty(false);
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title={product ? `Edit: ${product.name}` : 'New Quote Product'} maxWidthClass="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
        <TabsNav
          activeId={tab}
          onChange={setTab}
          ariaLabel="Product sections"
          idPrefix="quote-prod-tab"
          tabs={[
            { id: 'details', label: 'Details & Pricing' },
            { id: 'specs', label: 'Specs & Photos' },
            ...(product ? [{ id: 'nested' as const, label: 'Variants & Relations' }] : []),
          ]}
        />
        <div hidden={tab !== 'details'} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Product Name" required value={name} onChange={(e) => { setName(e.target.value); if (!product) setSlug(quoteSlugify(e.target.value)); setDirty(true); }} />
            <FormInput label="URL Slug" required value={slug} disabled={Boolean(product && product.status !== CONTENT_STATUS.DRAFT)} onChange={(e) => { setSlug(e.target.value); setDirty(true); }} />
            <FormSelect label="Category" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setDirty(true); }}>
              <option value="">None</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </FormSelect>
            <FormSelect label="Brand" value={brandId} onChange={(e) => { setBrandId(e.target.value); setDirty(true); }}>
              <option value="">None</option>
              {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </FormSelect>
            <FormInput label="Model" value={model} onChange={(e) => { setModel(e.target.value); setDirty(true); }} />
            <FormInput label="MPN / Part No" value={mpn} onChange={(e) => { setMpn(e.target.value); setDirty(true); }} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <FormInput label="MRP (₹)" type="number" step="0.01" value={mrpRupees} onChange={(e) => { setMrpRupees(e.target.value); setDirty(true); }} />
            <FormInput label="Offer Price (₹)" type="number" step="0.01" value={offerRupees} onChange={(e) => { setOfferRupees(e.target.value); setDirty(true); }} />
            <FormSelect label="Discount" value={discountType} onChange={(e) => { setDiscountType(e.target.value as PricingDiscountType); setDirty(true); }}>
              <option value="none">None</option><option value="fixed">Fixed</option><option value="percentage">Percent</option>
            </FormSelect>
            <FormInput label="Disc. Value" type="number" min="0" disabled={discountType === 'none'} value={discountValue} onChange={(e) => { setDiscountValue(e.target.value); setDirty(true); }} />
            <FormInput label="Unit" value={unit} onChange={(e) => { setUnit(e.target.value); setDirty(true); }} />
          </div>
          {product && <p className="text-xs text-[var(--brand-muted)]">Effective unit price: {formatInrFromPaise(product.effectivePricing.finalUnitPricePaise)}</p>}
          <FormTextarea label="Description" rows={2} value={description} onChange={(e) => { setDescription(e.target.value); setDirty(true); }} />
        </div>
        <div hidden={tab !== 'specs'} className="space-y-4">
          <FormSelect label="Form Template Override (Optional)" value={templateId} onChange={(e) => { setTemplateId(e.target.value); setDirty(true); }}>
            <option value="">Auto-resolve from category</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </FormSelect>
          <QuoteProductSpecFields token={token} categoryIds={categoryId ? [categoryId] : []} templateId={templateId || null} specifications={specifications} onChange={(next) => { setSpecifications(next); setDirty(true); }} />
          <GalleryManagerField label="Product Images" token={token} target={MEDIA_TARGETS.QUOTE_PRODUCTS} images={gallery} maxItems={QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} filenameHint={slug || name} defaultAlt={name} onChange={(next) => { setGallery(next); setDirty(true); }} onError={setError} />
        </div>
        {product && tab === 'nested' && <QuoteProductNestedPanel token={token} product={product} allProducts={allProducts} onUpdated={() => onSaved()} onError={setError} />}
        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--brand-border)]">
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary" loading={busy}>{product ? 'Save Changes' : 'Create Draft Product'}</Button>
        </div>
      </form>
    </ModalDialog>
  );
}
