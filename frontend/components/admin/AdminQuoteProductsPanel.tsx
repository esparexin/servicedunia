'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PERMISSIONS, type DeviceBrandDto, type QuoteCategoryResponse } from '@servicedunia/contracts';
import { fetchAllAdminQuoteBrands, fetchAllAdminQuoteCategories } from '@/lib/quote-admin-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PageHeader } from '@/components/ui/Card';
import { PlusIcon } from '@/components/ui/Icons';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav } from '@/components/ui/Tabs';
import { AdminQuoteCategoriesTab } from './AdminQuoteCategoriesTab';
import { AdminQuoteProductsTab } from './AdminQuoteProductsTab';

export function AdminQuoteProductsPanel() {
  const { token, admin, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_PRODUCTS_READ);
  const canWrite = can(PERMISSIONS.QUOTE_PRODUCTS_WRITE);
  const canPricingRead = can(PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ);
  const canPublish = can(PERMISSIONS.QUOTE_PRODUCTS_PUBLISH);
  const canCategoriesRead = can(PERMISSIONS.QUOTE_CATEGORIES_READ);
  const canBrandsRead = can(PERMISSIONS.SHARED_BRANDS_READ);
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<DeviceBrandDto[]>([]);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token || !canRead) return;
    const c = new AbortController();
    Promise.all([
      canCategoriesRead ? fetchAllAdminQuoteCategories(token, undefined, c.signal) : Promise.resolve([]),
      canBrandsRead ? fetchAllAdminQuoteBrands(token, c.signal) : Promise.resolve([]),
    ])
      .then(([cats, brList]) => { if (!c.signal.aborted) { setCategories(cats); setBrands(brList); } })
      .catch(() => {});
    return () => c.abort();
  }, [token, canRead, canCategoriesRead, canBrandsRead, reloadNonce]);

  return (
    <PermissionGate anyOf={[PERMISSIONS.QUOTE_PRODUCTS_READ]}>
      <div className="space-y-4">
        <PageHeader
          title="Quote Catalogue"
          action={canWrite ? (
            <Link
              href="/admin/quote-products/new"
              aria-label="Add product"
              className="sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-[var(--brand-accent)] text-white hover:bg-[var(--brand-accent-hover)]"
            >
              <PlusIcon className="w-4 h-4 shrink-0" />
            </Link>
          ) : undefined}
        />
        {canCategoriesRead && (
          <TabsNav activeId={tab} onChange={setTab} ariaLabel="Catalogue sections" idPrefix="quote-cat-tab" tabs={[{ id: 'products', label: 'Products' }, { id: 'categories', label: 'Categories' }]} />
        )}
        {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
        {tab === 'products' ? (
          <AdminQuoteProductsTab
            token={token || ''} canWrite={canWrite} canPricingRead={canPricingRead} canPublish={canPublish}
            categories={categories} brands={brands} reloadNonce={reloadNonce}
            onReload={() => setReloadNonce((n) => n + 1)} onError={setError}
          />
        ) : canCategoriesRead ? (
          <AdminQuoteCategoriesTab token={token || ''} userRole={admin?.role} categories={categories} onChanged={() => setReloadNonce((n) => n + 1)} />
        ) : null}
      </div>
    </PermissionGate>
  );
}
