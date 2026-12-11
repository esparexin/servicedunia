'use client';

import { useState } from 'react';
import {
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
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CategoryFormCard, type CategoryFormState } from './CategoryFormCard';

export function CategoryManagerPanel() {
  const { token, admin } = useAdminAuth();
  const isSuperAdmin = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState<CategoryFormState>({
    name: '', description: '', icon: '', status: 'DRAFT', navVisible: true,
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });

  const { data, loading, error, reload } = useAsyncResource(
    () => adminGetCategories(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status }).then((res) => res.data),
    { items: [] as Category[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status],
    Boolean(token),
  );
  const categories = data.items;

  const resetForm = () => {
    setForm({ name: '', description: '', icon: '', status: 'DRAFT', navVisible: true });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const payload = isSuperAdmin ? form : { name: form.name, description: form.description, icon: form.icon };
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

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && <SearchFilterBar query={pq.query} onQueryChange={pq.setQuery} placeholder="Search categories..." searchLabel="Search categories" />}

      {showForm && (
        <CategoryFormCard
          editId={editId}
          isSuperAdmin={isSuperAdmin}
          form={form}
          busy={busy}
          onChange={setForm}
          onSubmit={handleSubmit}
          onCancel={resetForm}
        />
      )}

      {loading ? <StateBanner tone="loading" message="Loading categories..." /> : categories.length === 0 ? <StateBanner tone="empty" message="No categories found." /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const status = cat.status || (cat.isArchived ? 'ARCHIVED' : cat.isActive === false ? 'DRAFT' : 'PUBLISHED');
            const canEdit = isSuperAdmin || status === 'DRAFT';
            return (
              <SectionCard key={cat._id} className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-blue-900">{cat.name}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
                    </div>
                  </div>
                  {isSuperAdmin && (
                    <Button size="sm" variant="ghost" onClick={() => runMutation(() => adminUpdateCategoryStatus(token || '', cat._id, status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'), 'Status updated.').then((ok) => ok && reload())}>
                      {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </Button>
                  )}
                </div>
                <p className="text-slate-600 text-sm line-clamp-2 min-h-[40px]">{cat.description || 'No description provided.'}</p>
                <div className="flex gap-2 pt-3 border-t border-slate-100 mt-auto">
                  <Button variant="secondary" size="sm" className="flex-1" disabled={!canEdit} onClick={() => { setEditId(cat._id); setForm({ name: cat.name, description: cat.description, icon: cat.icon || '', status, navVisible: cat.navVisible !== false }); setShowForm(true); }}>Edit</Button>
                  <Button variant="danger" size="sm" className="flex-1" disabled={!canEdit} onClick={() => setPendingDelete(cat)}>Delete</Button>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}
      {!loading && <PaginationBar {...data.pagination} onPageChange={pq.setPage} onLimitChange={pq.setLimit} itemLabel="categories" />}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Category" message={`Delete category "${pendingDelete?.name || ''}"?`} confirmLabel="Delete" loading={busy} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
