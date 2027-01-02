'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CONTENT_STATUS, ROLES, formatInrFromPaise,
  type AdminQuoteProductListItem, type ContentStatus, type DeviceBrandDto, type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import {
  deleteAdminQuoteProduct, fetchAllAdminQuoteBrands, fetchAllAdminQuoteCategories,
  fetchAdminQuoteProducts, updateAdminQuoteProductStatus,
} from '@/lib/quote-admin-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { CheckCircleIcon, DocumentIcon, PencilIcon, PlusIcon, StatusIcon, TrashIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TabsNav } from '@/components/ui/Tabs';
import { AdminQuoteCategoriesTab } from './AdminQuoteCategoriesTab';
import { AdminQuoteProductFilters } from './AdminQuoteProductFilters';
import { PUBLICATION_STATUS_FILTERS } from './BulkPublicationBar';

const PAGE_SIZE = 25;
const EDIT_LINK_CLS =
  'sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]';
const statusTone = (status: ContentStatus) =>
  status === CONTENT_STATUS.PUBLISHED ? 'success' : status === CONTENT_STATUS.ARCHIVED ? 'warning' : 'neutral';

export function AdminQuoteProductsPanel() {
  const { token, admin } = useAdminAuth();
  const isSuper = admin?.role === ROLES.SUPER_ADMIN;
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<AdminQuoteProductListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<DeviceBrandDto[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuoteProductListItem | null>(null);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    Promise.all([fetchAllAdminQuoteCategories(token, undefined, c.signal), fetchAllAdminQuoteBrands(token, c.signal)])
      .then(([cats, brList]) => { if (!c.signal.aborted) { setCategories(cats); setBrands(brList); } })
      .catch(() => {});
    return () => c.abort();
  }, [token, reloadNonce]);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    fetchAdminQuoteProducts(
      token,
      {
        limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, q: debouncedSearch || undefined,
        status: statusFilter || undefined, categoryId: categoryFilter || undefined, brandId: brandFilter || undefined,
      },
      c.signal,
    )
      .then((res) => { if (!c.signal.aborted) { setProducts(res.items); setTotal(res.total); setError(''); } })
      .catch((err: unknown) => { if (!c.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load products.'); });
    return () => c.abort();
  }, [token, debouncedSearch, statusFilter, categoryFilter, brandFilter, page, reloadNonce]);

  const handleStatus = async (item: AdminQuoteProductListItem, next: ContentStatus) => {
    if (!token) return;
    try { await updateAdminQuoteProductStatus(token, item.id, next); setReloadNonce((n) => n + 1); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Status update failed.'); }
  };

  const columns: Array<TableColumn<AdminQuoteProductListItem>> = [
    { key: 'name', header: 'Product', render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-[var(--brand-muted)]">{r.model || r.mpn || r.slug}</div></div> },
    { key: 'price', header: 'Offer / MRP', align: 'right', render: (r) => <span className="tabular-nums text-xs font-semibold">{formatInrFromPaise(r.offerPricePaise)} / {formatInrFromPaise(r.mrpPaise)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1">
          <StatusBadge tone={statusTone(r.status)} icon={<StatusIcon status={r.status} />}>{r.status}</StatusBadge>
          {r.specReviewRequired && <StatusBadge tone="warning">Review Specs</StatusBadge>}
        </div>
      ),
    },
    {
      key: 'actions', header: 'Actions', align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link href={`/admin/quote-products/${r.id}`} aria-label={`Edit ${r.name}`} className={EDIT_LINK_CLS}>
            <PencilIcon className="w-4 h-4 shrink-0" />
          </Link>
          {isSuper && (r.status !== CONTENT_STATUS.PUBLISHED
            ? <Button size="sm" variant="success" iconOnly icon={<CheckCircleIcon />} aria-label={`Publish ${r.name}`} onClick={() => handleStatus(r, CONTENT_STATUS.PUBLISHED)} />
            : <Button size="sm" variant="ghost" iconOnly icon={<DocumentIcon />} aria-label={`Move ${r.name} to Draft`} onClick={() => handleStatus(r, CONTENT_STATUS.DRAFT)} />)}
          {(isSuper || r.status === CONTENT_STATUS.DRAFT) && <Button size="sm" variant="danger" iconOnly icon={<TrashIcon />} aria-label={`Delete ${r.name}`} onClick={() => setDeleteTarget(r)} />}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quote Catalogue"
        action={(
          <Link
            href="/admin/quote-products/new"
            aria-label="Add product"
            className="sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-[var(--brand-accent)] text-white hover:bg-[var(--brand-accent-hover)]"
          >
            <PlusIcon className="w-4 h-4 shrink-0" />
          </Link>
        )}
      />
      <TabsNav activeId={tab} onChange={setTab} ariaLabel="Catalogue sections" idPrefix="quote-cat-tab" tabs={[{ id: 'products', label: 'Products' }, { id: 'categories', label: 'Categories' }]} />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {tab === 'products' ? (
        <>
          <SearchFilterBar
            query={search} onQueryChange={(v) => { setSearch(v); setPage(1); }} searchLabel="Search quote products" placeholder="Search name, model, MPN, or SKU..."
            collapsibleSearch filterVariant="select" filters={PUBLICATION_STATUS_FILTERS} activeFilter={statusFilter || 'all'} onFilterChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}
          />
          <AdminQuoteProductFilters categories={categories} brands={brands} categoryId={categoryFilter} brandId={brandFilter} onCategoryChange={(v) => { setCategoryFilter(v); setPage(1); }} onBrandChange={(v) => { setBrandFilter(v); setPage(1); }} />
          <DataTable caption="Quote catalogue products" columns={columns} rows={products} rowKey={(r) => r.id} pagination={{ page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), limit: PAGE_SIZE, total, itemLabel: 'products', onPageChange: setPage }} />
        </>
      ) : (
        <AdminQuoteCategoriesTab token={token || ''} userRole={admin?.role} categories={categories} onChanged={() => setReloadNonce((n) => n + 1)} />
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)} title="Delete Quote Product" message={`Delete "${deleteTarget?.name || ''}"?`}
        onConfirm={async () => { if (!token || !deleteTarget) return; await deleteAdminQuoteProduct(token, deleteTarget.id); setDeleteTarget(null); setReloadNonce((n) => n + 1); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
