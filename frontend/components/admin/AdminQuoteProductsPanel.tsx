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
import { AdminQuoteProductsTab } from './AdminQuoteProductsTab';

export function AdminQuoteProductsPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_PRODUCTS_READ);
  const canWrite = can(PERMISSIONS.QUOTE_PRODUCTS_WRITE);
  const canPricingRead = can(PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ);
  const canPublish = can(PERMISSIONS.QUOTE_PRODUCTS_PUBLISH);
  const canCategoriesRead = can(PERMISSIONS.QUOTE_CATEGORIES_READ);
  const canBrandsRead = can(PERMISSIONS.SHARED_BRANDS_READ);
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
          title="Products"
          subtitle="Manage Smart Quote catalogue items, specifications, pricing, and publication state."
          action={canWrite ? (
            <Link
              href="/admin/quote-products/new"
              className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--brand-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-accent-hover)] transition-colors"
            >
              <PlusIcon className="w-4 h-4 shrink-0" />
              <span>New Product</span>
            </Link>
          ) : undefined}
        />
        {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
        <AdminQuoteProductsTab
          token={token || ''} canWrite={canWrite} canPricingRead={canPricingRead} canPublish={canPublish}
          categories={categories} brands={brands} reloadNonce={reloadNonce}
          onReload={() => setReloadNonce((n) => n + 1)} onError={setError}
        />
      </div>
    </PermissionGate>
  );
}
