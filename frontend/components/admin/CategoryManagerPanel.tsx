'use client';

import { useState } from 'react';
import type { ContentStatus } from '@servicedunia/contracts';
import {
  adminBulkUpdateCategoriesStatus,
  adminCreateCategory,
  adminDeleteCategory,
  adminGetCategories,
  adminUpdateCategory,
  adminUpdateCategoryStatus,
  EMPTY_PAGINATION,
  type Category,
} from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { formatBulkPublicationNotice } from './BulkPublicationBar';
import { CategoryFormCard, type CategoryFormState } from './CategoryFormCard';
import { CategoryItemCard } from './CategoryItemCard';
import { PublicationToolbar } from './PublicationToolbar';

export function CategoryManagerPanel() {
  const { token, admin } = useAdminAuth();
  const isSuperAdmin = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState<CategoryFormState>({
    name: '', description: '', icon: '', sortOrder: 100, images: [], status: 'DRAFT', navVisible: true,
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' }, initialSortBy: 'name', initialSortOrder: 'asc' });
  const sel = useBulkSelection();

  const { data, loading, error, reload } = useAsyncResource(
    () => adminGetCategories(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status, sortBy: pq.sortBy, sortOrder: pq.sortOrder }).then((res) => res.data),
    { items: [] as Category[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );
  const categories = data.items;

  const resetForm = () => {
    setForm({ name: '', description: '', icon: '', sortOrder: 100, images: [], status: 'DRAFT', navVisible: true });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const payload = isSuperAdmin
      ? form
      : { name: form.name, description: form.description, icon: form.icon, sortOrder: form.sortOrder, images: form.images };
    const saved = await runMutation(
      () => (editId ? adminUpdateCategory(token, editId, payload) : adminCreateCategory(token, payload)),
      `Category ${editId ? 'updated' : 'created as Draft'}.`,
    );
    if (saved) { resetForm(); reload(); }
  };

  const confirmDelete = async () => {
    if (!token || !pendingDelete) return;
    const deleted = await runMutation(() => adminDeleteCategory(token, pendingDelete._id), `Category "${pendingDelete.name}" deleted.`);
    if (deleted) { setPendingDelete(null); reload(); }
  };

  const handleBulk = async (status: ContentStatus) => {
    if (!token || sel.selectedIds.length === 0) return;
    const res = await runMutation(() => adminBulkUpdateCategoriesStatus(token, sel.selectedIds, status));
    if (res?.data) {
      setNotice({ tone: res.data.failed.length > 0 ? 'error' : 'success', message: formatBulkPublicationNotice(res.data) });
      sel.clearSelection();
      reload();
    }
  };
  const pageIds = categories.map((c) => c._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Manage Categories</h1>
          <p className="text-slate-600 text-sm">New categories default to Draft. Only Super Admin may publish or archive categories.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>
          {showForm ? 'Cancel' : '+ Add Category'}
        </Button>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && token && (
        <PublicationToolbar
          token={token}
          entityType="CATEGORY"
          isSuperAdmin={isSuperAdmin}
          pq={pq}
          sel={sel}
          statusKey="status"
          searchPlaceholder="Search categories..."
          searchLabel="Search categories"
          pageIds={pageIds}
          busy={busy}
          onBulkUpdate={handleBulk}
        />
      )}

      {showForm && (
        <CategoryFormCard
          token={token || ''} editId={editId} isSuperAdmin={isSuperAdmin} form={form}
          fieldErrors={fieldErrors} onClearError={clearFieldError} busy={busy} onChange={setForm}
          onUploadError={(msg) => setNotice({ tone: 'error', message: msg })}
          onSubmit={handleSubmit} onCancel={resetForm}
        />
      )}

      {loading ? <StateBanner tone="loading" message="Loading categories..." /> : categories.length === 0 ? <StateBanner tone="empty" message="No categories found." /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <CategoryItemCard
              key={cat._id}
              category={cat}
              isSuperAdmin={isSuperAdmin}
              selected={sel.isSelected(cat._id)}
              onToggleSelect={() => sel.toggleId(cat._id)}
              onToggleStatus={(next) => runMutation(() => adminUpdateCategoryStatus(token || '', cat._id, next), 'Status updated.').then((ok) => ok && reload())}
              onEdit={(status) => {
                setEditId(cat._id);
                setForm({ name: cat.name, description: cat.description, icon: cat.icon || '', sortOrder: cat.sortOrder ?? 100, images: cat.images || [], status, navVisible: cat.navVisible !== false });
                setShowForm(true);
              }}
              onDelete={() => setPendingDelete(cat)}
            />
          ))}
        </div>
      )}
      {!loading && <PaginationBar {...data.pagination} onPageChange={(p) => { sel.clearSelection(); pq.setPage(p); }} onLimitChange={(l) => { sel.clearSelection(); pq.setLimit(l); }} itemLabel="categories" />}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Category" message={`Delete category "${pendingDelete?.name || ''}"?`} confirmLabel="Delete" loading={busy} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
