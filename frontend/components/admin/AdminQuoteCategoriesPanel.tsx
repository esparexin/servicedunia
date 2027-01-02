'use client';

import { useEffect, useState } from 'react';
import { PERMISSIONS, type QuoteCategoryResponse } from '@servicedunia/contracts';
import { fetchAllAdminQuoteCategories } from '@/lib/quote-admin-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PageHeader } from '@/components/ui/Card';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { AdminQuoteCategoriesTab } from './AdminQuoteCategoriesTab';

/** Standalone admin route view for managing nested SmartQuote categories & subcategories. */
export function AdminQuoteCategoriesPanel() {
  const { token, admin, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_CATEGORIES_READ);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token || !canRead) return;
    const c = new AbortController();
    fetchAllAdminQuoteCategories(token, undefined, c.signal)
      .then((cats) => {
        if (!c.signal.aborted) {
          setCategories(cats);
          setError('');
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!c.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load quote categories.');
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [token, canRead, reloadNonce]);

  return (
    <PermissionGate anyOf={[PERMISSIONS.QUOTE_CATEGORIES_READ]}>
    <div className="space-y-4">
      <PageHeader
        title="Quote Categories & Subcategories"
        subtitle="Manage multi-level product hierarchies, parent-child links, images, and category attributes."
      />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {loading ? (
        <SkeletonPanel variant="table" label="Loading quote categories" />
      ) : (
        <AdminQuoteCategoriesTab
          token={token || ''}
          userRole={admin?.role}
          categories={categories}
          onChanged={() => setReloadNonce((n) => n + 1)}
        />
      )}
    </div>
    </PermissionGate>
  );
}
