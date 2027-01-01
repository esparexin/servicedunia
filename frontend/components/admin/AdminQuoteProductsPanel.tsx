'use client';

import { useEffect, useState } from 'react';
import {
  CONTENT_STATUS,
  ROLES,
  formatInrFromPaise,
  type AdminQuoteProductDetailResponse,
  type AdminQuoteProductListItem,
  type ContentStatus,
  type DeviceBrandDto,
  type FormTemplateDto,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import {
  deleteAdminQuoteProduct,
  fetchAdminQuoteBrands,
  fetchAdminQuoteCategories,
  fetchAdminQuoteProductById,
  fetchAdminQuoteProducts,
  updateAdminQuoteProductStatus,
} from '@/lib/quote-admin-api';
import { fetchFormTemplates } from '@/lib/quote-master-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TabsNav } from '@/components/ui/Tabs';
import { AdminQuoteCategoriesTab } from './AdminQuoteCategoriesTab';
import { AdminQuoteProductModal } from './AdminQuoteProductModal';

const PAGE_SIZE = 25;

export function AdminQuoteProductsPanel() {
  const { token, admin } = useAdminAuth();
  const isSuper = admin?.role === ROLES.SUPER_ADMIN;
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<AdminQuoteProductListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<DeviceBrandDto[]>([]);
  const [templates, setTemplates] = useState<FormTemplateDto[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminQuoteProductDetailResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuoteProductListItem | null>(null);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    Promise.all([
      fetchAdminQuoteCategories(token, { limit: 100 }, c.signal),
      fetchAdminQuoteBrands(token, c.signal),
      fetchFormTemplates(token, c.signal),
    ])
      .then(([catRes, brandList, tplList]) => {
        if (c.signal.aborted) return;
        setCategories(catRes.items);
        setBrands(brandList || []);
        setTemplates(tplList);
      })
      .catch(() => {});
    return () => c.abort();
  }, [token, reloadNonce]);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    fetchAdminQuoteProducts(
      token,
      { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, q: debouncedSearch || undefined, status: statusFilter || undefined },
      c.signal,
    )
      .then((res) => { if (!c.signal.aborted) { setProducts(res.items); setTotal(res.total); setError(''); } })
      .catch((err: unknown) => { if (!c.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load products.'); });
    return () => c.abort();
  }, [token, debouncedSearch, statusFilter, page, reloadNonce]);

  const handleStatus = async (item: AdminQuoteProductListItem, next: ContentStatus) => {
    if (!token) return;
    try {
      await updateAdminQuoteProductStatus(token, item.id, next);
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const columns: Array<TableColumn<AdminQuoteProductListItem>> = [
    { key: 'name', header: 'Product', render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-[var(--brand-muted)]">{r.model || r.mpn || r.slug}</div></div> },
    { key: 'price', header: 'Offer / MRP', align: 'right', render: (r) => <span className="tabular-nums text-xs font-semibold">{formatInrFromPaise(r.offerPricePaise)} / {formatInrFromPaise(r.mrpPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge tone={r.status === CONTENT_STATUS.PUBLISHED ? 'success' : 'neutral'}>{r.status}</StatusBadge> },
    {
      key: 'actions', header: 'Actions', align: 'right',
      render: (r) => (
        <div className="inline-flex flex-wrap justify-end gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => token && fetchAdminQuoteProductById(token, r.id).then((d) => { setEditing(d); setModalOpen(true); })}>Edit</Button>
          {isSuper && (r.status !== CONTENT_STATUS.PUBLISHED ? <Button size="sm" variant="success" onClick={() => handleStatus(r, CONTENT_STATUS.PUBLISHED)}>Publish</Button> : <Button size="sm" variant="ghost" onClick={() => handleStatus(r, CONTENT_STATUS.DRAFT)}>Unpublish</Button>)}
          {(isSuper || r.status === CONTENT_STATUS.DRAFT) && <Button size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Delete</Button>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Quote Catalogue" subtitle="Manage hardware products, pricing, images, and categories." action={<Button size="sm" variant="primary" onClick={() => { setEditing(null); setModalOpen(true); }}>+ New Product</Button>} />
      <TabsNav activeId={tab} onChange={setTab} ariaLabel="Catalogue sections" idPrefix="quote-cat-tab" tabs={[{ id: 'products', label: 'Products' }, { id: 'categories', label: 'Categories' }]} />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {tab === 'products' ? (
        <>
          <SearchFilterBar query={search} onQueryChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, model, MPN, or SKU..." filters={Object.values(CONTENT_STATUS).map((s) => ({ label: s, value: s }))} activeFilter={statusFilter} onFilterChange={(v) => { setStatusFilter(v); setPage(1); }} />
          <DataTable caption="Quote catalogue products" columns={columns} rows={products} rowKey={(r) => r.id} pagination={{ page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), limit: PAGE_SIZE, total, itemLabel: 'products', onPageChange: setPage }} />
        </>
      ) : (
        <AdminQuoteCategoriesTab token={token || ''} userRole={admin?.role} categories={categories} onChanged={() => setReloadNonce((n) => n + 1)} />
      )}
      {modalOpen && (
        <AdminQuoteProductModal
          key={editing?.id || 'create'}
          open={modalOpen}
          token={token || ''}
          product={editing}
          categories={categories}
          brands={brands}
          templates={templates}
          allProducts={products.map((p) => ({ id: p.id, name: p.name }))}
          onClose={() => { setModalOpen(false); setEditing(null); }}
          onSaved={() => setReloadNonce((n) => n + 1)}
        />
      )}
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Quote Product" message={`Delete "${deleteTarget?.name || ''}"?`} onConfirm={async () => { if (!token || !deleteTarget) return; await deleteAdminQuoteProduct(token, deleteTarget.id); setDeleteTarget(null); setReloadNonce((n) => n + 1); }} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
