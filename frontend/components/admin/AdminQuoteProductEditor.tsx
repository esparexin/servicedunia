'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  CONTENT_STATUS,
  PRICING_DISCOUNT_TYPES,
  paiseToRupeeInput,
  quoteSlugify,
  rupeesToPaise,
  type AdminQuoteProductDetailResponse,
  type DeviceBrandDto,
  type FormTemplateDto,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import { createAdminQuoteProduct, fetchAdminQuoteBrands, fetchAdminQuoteCategories, fetchAdminQuoteProductById, fetchAdminQuoteProducts, updateAdminQuoteProduct } from '@/lib/quote-admin-api';
import { fetchFormTemplates } from '@/lib/quote-master-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav } from '@/components/ui/Tabs';
import { AdminQuoteProductFormBody, type ProductEditorValues } from './AdminQuoteProductFormBody';

const toInitialValues = (product: AdminQuoteProductDetailResponse | null): ProductEditorValues => ({
  name: product?.name || '', slug: product?.slug || '', brandId: product?.brandId || '', categoryId: product?.categories[0]?.id || '',
  templateId: product?.templateId || '', model: product?.model || '', mpn: product?.mpn || '', unit: product?.unit || 'piece',
  description: product?.description || '', mrpRupees: paiseToRupeeInput(product?.mrpPaise || 0, true), offerRupees: paiseToRupeeInput(product?.offerPricePaise || 0, true),
  discountType: product?.discountType || PRICING_DISCOUNT_TYPES.NONE, discountValue: String(product?.discountValue || 0), specifications: product?.specifications || {},
  gallery: (product?.images || []).map((img, idx) => ({ secure_url: img.url, public_id: '', alt: img.altText || '', order: idx })),
});

export function AdminQuoteProductEditor({ productId }: { productId?: string }) {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [tab, setTab] = useState<'details' | 'specs' | 'nested'>('details');
  const [product, setProduct] = useState<AdminQuoteProductDetailResponse | null>(null);
  const [values, setValues] = useState<ProductEditorValues>(() => toInitialValues(null));
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<DeviceBrandDto[]>([]);
  const [templates, setTemplates] = useState<FormTemplateDto[]>([]);
  const [allProducts, setAllProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(dirty);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    Promise.all([
      fetchAdminQuoteCategories(token, { limit: 100 }, c.signal),
      fetchAdminQuoteBrands(token, c.signal),
      fetchFormTemplates(token, c.signal),
      fetchAdminQuoteProducts(token, { limit: 100 }, c.signal),
      productId ? fetchAdminQuoteProductById(token, productId, c.signal) : Promise.resolve(null),
    ])
      .then(([catRes, brandList, tplList, listRes, prodDoc]) => {
        if (c.signal.aborted) return;
        setCategories(Array.isArray(catRes?.items) ? catRes.items : []);
        setBrands(Array.isArray(brandList) ? brandList : []);
        setTemplates(Array.isArray(tplList) ? tplList : []);
        setAllProducts(Array.isArray(listRes?.items) ? listRes.items.map((p) => ({ id: p.id, name: p.name })) : []);
        setProduct(prodDoc);
        setValues(toInitialValues(prodDoc));
        setDirty(false);
        setError('');
        setLoadedKey(productId || 'new');
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load product editor.');
        setLoadedKey(productId || 'new');
      });
    return () => c.abort();
  }, [token, productId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setSavedNotice('');
    setBusy(true);
    try {
      const payload = {
        name: values.name.trim(), slug: values.slug.trim() || quoteSlugify(values.name),
        brandId: values.brandId || null, categoryIds: values.categoryId ? [values.categoryId] : [], templateId: values.templateId || null,
        model: values.model.trim() || null, mpn: values.mpn.trim() || null, unit: values.unit.trim() || 'piece', description: values.description.trim() || null,
        mrpPaise: values.mrpRupees ? rupeesToPaise(values.mrpRupees) : 0, offerPricePaise: values.offerRupees ? rupeesToPaise(values.offerRupees) : 0,
        discountType: values.discountType,
        discountValue: values.discountType === 'fixed' ? rupeesToPaise(values.discountValue || '0') : Math.round(Number(values.discountValue || '0')),
        specifications: values.specifications,
        images: values.gallery.map((g, idx) => ({ url: g.secure_url, altText: g.alt || '', sortOrder: idx, isPrimary: idx === 0, rightsStatus: 'manual_upload' as const })),
      };
      if (product) {
        const updated = await updateAdminQuoteProduct(token, product.id, payload);
        setProduct(updated);
        setDirty(false);
        setSavedNotice('Product changes saved.');
      } else {
        const created = await createAdminQuoteProduct(token, { ...payload, status: CONTENT_STATUS.DRAFT, variants: [] });
        setDirty(false);
        router.replace(`/admin/quote-products/${created.id}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setBusy(false);
    }
  };

  if (loadedKey !== (productId || 'new')) return <SkeletonPanel variant="detail" label="Loading quote product editor" />;

  return (
    <div className="max-w-4xl pb-24 md:pb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => guardAction(() => router.push('/admin/quote-products'))} className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]">
          <ArrowLeftIcon /> Quote Catalogue
        </button>
        <div className="hidden md:flex items-center gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => guardAction(() => router.push('/admin/quote-products'))}>Cancel</Button>
          <Button type="submit" form="admin-quote-product-form" size="sm" variant="primary" loading={busy}>{product ? 'Save Changes' : 'Create Draft Product'}</Button>
        </div>
      </div>

      <PageHeader title={product ? `Edit: ${product.name}` : 'New Quote Product'} />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {savedNotice && <StateBanner tone="success" message={savedNotice} onDismiss={() => setSavedNotice('')} />}

      <form id="admin-quote-product-form" onSubmit={handleSubmit} className="space-y-4">
        <TabsNav activeId={tab} onChange={setTab} ariaLabel="Product sections" idPrefix="quote-prod-tab" tabs={[{ id: 'details', label: 'Details & Pricing' }, { id: 'specs', label: 'Specs & Photos' }, ...(product ? [{ id: 'nested' as const, label: 'Variants & Relations' }] : [])]} />
        <AdminQuoteProductFormBody tab={tab} token={token || ''} product={product} values={values} categories={categories} brands={brands} templates={templates} allProducts={allProducts} onPatch={(patch) => { setValues((prev) => ({ ...prev, ...patch })); setDirty(true); }} onNestedUpdated={setProduct} onError={setError} />
      </form>

      <MobileActionBar ariaLabel="Save product">
        <Button type="button" size="sm" variant="ghost" onClick={() => guardAction(() => router.push('/admin/quote-products'))}>Cancel</Button>
        <Button type="submit" form="admin-quote-product-form" variant="primary" className="flex-1" loading={busy}>{product ? 'Save Product' : 'Create Draft'}</Button>
      </MobileActionBar>

      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Changes?" message="You have unsaved edits on this product. Discard and return to catalogue?" confirmLabel="Discard" danger onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
  );
}
