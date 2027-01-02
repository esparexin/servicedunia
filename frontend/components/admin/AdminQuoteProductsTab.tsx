'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CONTENT_STATUS, formatInrFromPaise,
  type AdminQuoteProductListItem, type ContentStatus, type DeviceBrandDto, type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import { deleteAdminQuoteProduct, fetchAdminQuoteProducts, updateAdminQuoteProductStatus } from '@/lib/quote-admin-api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Button } from '@/components/ui/Button';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { CheckCircleIcon, DocumentIcon, PencilIcon, StatusIcon, TrashIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AdminQuoteProductFilters } from './AdminQuoteProductFilters';
import { PUBLICATION_STATUS_FILTERS } from './BulkPublicationBar';

const PAGE_SIZE = 25;
const EDIT_LINK_CLS =
  'sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]';
const statusTone = (status: ContentStatus) =>
  status === CONTENT_STATUS.PUBLISHED ? 'success' : status === CONTENT_STATUS.ARCHIVED ? 'warning' : 'neutral';

export function AdminQuoteProductsTab({
  token,
  canWrite,
  canPricingRead,
  canPublish,
  categories,
  brands,
  reloadNonce,
  onReload,
  onError,
}: {
  token: string;
  canWrite: boolean;
  canPricingRead: boolean;
  canPublish: boolean;
  categories: QuoteCategoryResponse[];
  brands: DeviceBrandDto[];
  reloadNonce: number;
  onReload: () => void;
  onError: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<AdminQuoteProductListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuoteProductListItem | null>(null);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    fetchAdminQuoteProducts(
      token,
      { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, q: debouncedSearch || undefined, status: statusFilter || undefined, categoryId: categoryFilter || undefined, brandId: brandFilter || undefined },
      c.signal,
    )
      .then((res) => { if (!c.signal.aborted) { setProducts(res.items); setTotal(res.total); onError(''); } })
      .catch((err: unknown) => { if (!c.signal.aborted) onError(err instanceof Error ? err.message : 'Unable to load products.'); });
    return () => c.abort();
  }, [token, debouncedSearch, statusFilter, categoryFilter, brandFilter, page, reloadNonce, onError]);

  const handleStatus = async (item: AdminQuoteProductListItem, next: ContentStatus) => {
    if (!token || !canPublish) return;
    try { await updateAdminQuoteProductStatus(token, item.id, next); onReload(); }
    catch (err: unknown) { onError(err instanceof Error ? err.message : 'Status update failed.'); }
  };

  const columns: Array<TableColumn<AdminQuoteProductListItem>> = [
    { key: 'name', header: 'Product', render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-[var(--brand-muted)]">{r.model || r.mpn || r.slug}</div></div> },
    ...(canPricingRead ? [{
      key: 'price', header: 'Offer / MRP', align: 'right' as const,
      render: (r: AdminQuoteProductListItem) => (
        <span className="tabular-nums text-xs font-semibold">
          {r.offerPricePaise !== undefined && r.mrpPaise !== undefined ? `${formatInrFromPaise(r.offerPricePaise)} / ${formatInrFromPaise(r.mrpPaise)}` : 'Restricted'}
        </span>
      ),
    }] : []),
    {
      key: 'status', header: 'Status',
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
          {canPublish && (r.status !== CONTENT_STATUS.PUBLISHED
            ? <Button size="sm" variant="success" iconOnly icon={<CheckCircleIcon />} aria-label={`Publish ${r.name}`} onClick={() => handleStatus(r, CONTENT_STATUS.PUBLISHED)} />
            : <Button size="sm" variant="ghost" iconOnly icon={<DocumentIcon />} aria-label={`Move ${r.name} to Draft`} onClick={() => handleStatus(r, CONTENT_STATUS.DRAFT)} />)}
          {(canPublish || (canWrite && r.status === CONTENT_STATUS.DRAFT)) && <Button size="sm" variant="danger" iconOnly icon={<TrashIcon />} aria-label={`Delete ${r.name}`} onClick={() => setDeleteTarget(r)} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <SearchFilterBar
        query={search} onQueryChange={(v) => { setSearch(v); setPage(1); }} searchLabel="Search quote products" placeholder="Search name, model, MPN, or SKU..."
        collapsibleSearch filterVariant="select" filters={PUBLICATION_STATUS_FILTERS} activeFilter={statusFilter || 'all'} onFilterChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}
      />
      <AdminQuoteProductFilters categories={categories} brands={brands} categoryId={categoryFilter} brandId={brandFilter} onCategoryChange={(v) => { setCategoryFilter(v); setPage(1); }} onBrandChange={(v) => { setBrandFilter(v); setPage(1); }} />
      <DataTable caption="Quote catalogue products" columns={columns} rows={products} rowKey={(r) => r.id} pagination={{ page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), limit: PAGE_SIZE, total, itemLabel: 'products', onPageChange: setPage }} />
      <ConfirmDialog
        open={Boolean(deleteTarget)} title="Delete Quote Product" message={`Delete "${deleteTarget?.name || ''}"?`}
        onConfirm={async () => { if (!token || !deleteTarget) return; await deleteAdminQuoteProduct(token, deleteTarget.id); setDeleteTarget(null); onReload(); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
