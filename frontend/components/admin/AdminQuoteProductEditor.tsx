'use client';

import { useCallback, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  CONTENT_STATUS, PERMISSIONS, type AdminQuoteProductDetailResponse, type DeviceBrandDto,
  type FormTemplateDto, type MasterModelDto, type MasterUnitDto, type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import {
  buildQuoteProductPayload, createAdminQuoteProduct, fetchAllAdminQuoteBrands, fetchAllAdminQuoteCategories,
  fetchAdminQuoteProductById, fetchAllAdminQuoteProducts, toInitialQuoteProductValues, updateAdminQuoteProduct,
  type QuoteProductEditorValues,
} from '@/lib/quote-admin-api';
import { fetchFormTemplates, fetchMasterModels, fetchMasterUnits } from '@/lib/quote-master-api';
import { useAbortableLoad } from '@/hooks/useAbortableLoad';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useSmartProductAutofill } from '@/hooks/useSmartProductAutofill';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav } from '@/components/ui/Tabs';
import { AdminQuoteProductFormBody } from './AdminQuoteProductFormBody';
import { QuoteProductAutofillBar } from './QuoteProductAutofillBar';

export function AdminQuoteProductEditor({ productId }: { productId?: string }) {
  const router = useRouter();
  const { token, can } = useAdminAuth();
  const [canRead, canWrite, canPricingRead, canPricingWrite, canMaster, canCategories, canBrands] = [
    can(PERMISSIONS.QUOTE_PRODUCTS_READ), can(PERMISSIONS.QUOTE_PRODUCTS_WRITE), can(PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ),
    can(PERMISSIONS.QUOTE_PRODUCTS_PRICING_WRITE), can(PERMISSIONS.QUOTE_MASTER_DATA_READ), can(PERMISSIONS.QUOTE_CATEGORIES_READ), can(PERMISSIONS.SHARED_BRANDS_READ),
  ];
  const [tab, setTab] = useState<'details' | 'specs' | 'nested'>('details');
  const [product, setProduct] = useState<AdminQuoteProductDetailResponse | null>(null);
  const [values, setValues] = useState<QuoteProductEditorValues>(() => toInitialQuoteProductValues(null));
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<DeviceBrandDto[]>([]);
  const [templates, setTemplates] = useState<FormTemplateDto[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [models, setModels] = useState<MasterModelDto[]>([]);
  const [allProducts, setAllProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(dirty);
  const handlePatch = useCallback((p: Partial<QuoteProductEditorValues>, markDirty = true) => {
    setValues((v) => ({ ...v, ...p }));
    if (markDirty) setDirty(true);
  }, []);
  const autofill = useSmartProductAutofill({ token, currentProductId: product?.id, values, brands, models, units, onApplyPatch: handlePatch });

  useAbortableLoad(
    token && canRead ? `${token}:${productId || 'new'}` : '',
    (signal) => Promise.all([
      canCategories ? fetchAllAdminQuoteCategories(token!, undefined, signal) : Promise.resolve([]),
      canBrands ? fetchAllAdminQuoteBrands(token!, signal) : Promise.resolve([]),
      canMaster ? fetchFormTemplates(token!, signal) : Promise.resolve([]),
      canMaster ? fetchMasterUnits(token!, signal) : Promise.resolve([]),
      canMaster ? fetchMasterModels(token!, signal) : Promise.resolve([]),
      fetchAllAdminQuoteProducts(token!, undefined, signal),
      productId ? fetchAdminQuoteProductById(token!, productId, signal) : Promise.resolve(null),
    ]),
    ([catList, brandList, tplList, unitList, modelList, prodList, prodDoc]) => {
      setCategories(Array.isArray(catList) ? catList : []); setBrands(Array.isArray(brandList) ? brandList : []);
      setTemplates(Array.isArray(tplList) ? tplList : []); setUnits(Array.isArray(unitList) ? unitList : []);
      setModels(Array.isArray(modelList) ? modelList : []);
      setAllProducts(Array.isArray(prodList) ? prodList.map((p) => ({ id: p.id, name: p.name })) : []);
      setProduct(prodDoc); setValues(toInitialQuoteProductValues(prodDoc)); setDirty(false); setError(''); setLoadedKey(productId || 'new');
    },
    (err) => { setError(err instanceof Error ? err.message : 'Unable to load product editor.'); setLoadedKey(productId || 'new'); },
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !canWrite) return;
    setError(''); setSavedNotice(''); setBusy(true);
    try {
      const payload = buildQuoteProductPayload(values, canPricingWrite);
      if (product) {
        const updated = await updateAdminQuoteProduct(token, product.id, payload);
        setProduct(updated); setDirty(false); setSavedNotice('Product changes saved.');
      } else {
        const created = await createAdminQuoteProduct(token, { mrpPaise: 0, offerPricePaise: 0, discountType: 'none', discountValue: 0, ...payload, status: CONTENT_STATUS.DRAFT, variants: [] });
        setDirty(false); router.replace(`/admin/quote-products/${created.id}`);
      }
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Unable to save product.'); }
    finally { setBusy(false); }
  };

  if (!canRead || (!productId && !canWrite)) return <PermissionGate anyOf={[productId ? PERMISSIONS.QUOTE_PRODUCTS_READ : PERMISSIONS.QUOTE_PRODUCTS_WRITE]}>{null}</PermissionGate>;
  if (loadedKey !== (productId || 'new')) return <SkeletonPanel variant="detail" label="Loading quote product editor" />;

  return (
    <div className="max-w-4xl pb-24 md:pb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => guardAction(() => router.push('/admin/quote-products'))}
          className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
        >
          <ArrowLeftIcon /> Quote Catalogue
        </button>
        {canWrite && (
          <div className="hidden md:flex items-center gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => guardAction(() => router.push('/admin/quote-products'))}>Cancel</Button>
            <Button type="submit" form="admin-quote-product-form" size="sm" variant="primary" loading={busy}>{product ? 'Save Changes' : 'Create Draft Product'}</Button>
          </div>
        )}
      </div>

      <PageHeader title={product ? `Edit: ${product.name}` : 'New Quote Product'} />
      {product?.specReviewRequired && <StateBanner tone="warning" message="Template or attribute rules changed after publication. Review and save specifications to clear this notice." />}
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {savedNotice && <StateBanner tone="success" message={savedNotice} onDismiss={() => setSavedNotice('')} />}

      <form id="admin-quote-product-form" onSubmit={handleSubmit} className="space-y-4">
        <TabsNav
          activeId={tab} onChange={setTab} ariaLabel="Product sections" idPrefix="quote-prod-tab"
          tabs={[{ id: 'details', label: canPricingRead ? 'Details & Pricing' : 'Product Details' }, { id: 'specs', label: 'Specs & Photos' }, ...(product ? [{ id: 'nested' as const, label: 'Variants & Relations' }] : [])]}
        />
        <QuoteProductAutofillBar autofill={autofill} />
        <AdminQuoteProductFormBody
          tab={tab} token={token || ''} product={product} values={values}
          canPricingRead={canPricingRead} canPricingWrite={canPricingWrite} canWrite={canWrite}
          categories={categories} brands={brands} templates={templates} units={units} models={models} allProducts={allProducts}
          resolvedFields={autofill.resolvedFields} autoDeterminedSlugs={autofill.autoDeterminedSlugs}
          onPatch={handlePatch} onNestedUpdated={setProduct} onError={setError}
        />
      </form>

      {canWrite && (
        <MobileActionBar ariaLabel="Save product">
          <Button type="button" size="sm" variant="ghost" onClick={() => guardAction(() => router.push('/admin/quote-products'))}>Cancel</Button>
          <Button type="submit" form="admin-quote-product-form" variant="primary" className="flex-1" loading={busy}>{product ? 'Save Product' : 'Create Draft'}</Button>
        </MobileActionBar>
      )}

      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Changes?" message="You have unsaved edits on this product. Discard and return to catalogue?" confirmLabel="Discard" danger onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
  );
}
