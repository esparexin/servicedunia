'use client';

import { useState } from 'react';
import {
  adminCreateCategory,
  adminDeleteCategory,
  adminGetCategories,
  adminUpdateCategory,
  type Category,
} from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function CategoryManagerPanel() {
  const { token } = useAdminAuth();
  const [form, setForm] = useState({ name: '', description: '', icon: '', isArchived: false });
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();

  const { data: categories, loading, error, reload } = useAsyncResource(
    () => adminGetCategories(token || '').then((res) => res.data),
    [] as Category[],
    [token],
    Boolean(token),
  );

  const resetForm = () => {
    setForm({ name: '', description: '', icon: '', isArchived: false });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const saved = await runMutation(
      () => (editId ? adminUpdateCategory(token, editId, form) : adminCreateCategory(token, form)),
      `Category ${editId ? 'updated' : 'created'} successfully.`,
    );
    if (saved) {
      resetForm();
      reload();
    }
  };

  const confirmDelete = async () => {
    if (!token || !pendingDelete) return;
    const deleted = await runMutation(
      () => adminDeleteCategory(token, pendingDelete._id),
      `Category "${pendingDelete.name}" deleted.`,
    );
    if (deleted) {
      setPendingDelete(null);
      reload();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Manage Categories</h1>
          <p className="text-slate-600 text-sm">Organize services into clear customer-facing categories.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>
          {showForm ? 'Cancel' : '+ Add Category'}
        </Button>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {showForm && (
        <SectionCard>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <h2 className="col-span-full text-lg font-bold text-blue-900">{editId ? 'Edit Category' : 'Create New Category'}</h2>
            <FormInput label="Category Name" required placeholder="e.g. Laptop Repair" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            <FormInput label="Icon (Emoji)" placeholder="e.g. 💻" value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} />
            <div className="col-span-full">
              <FormInput label="Description" placeholder="Brief description of this category" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <label className="col-span-full flex items-center gap-2 text-sm font-semibold text-amber-900 bg-amber-50 p-3 rounded-xl border border-amber-200 cursor-pointer">
              <input type="checkbox" checked={form.isArchived} onChange={(e) => setForm((f) => ({ ...f, isArchived: e.target.checked }))} className="w-4 h-4 rounded border-slate-300" />
              <span>Archive category from main public listings (keep direct URL active)</span>
            </label>
            <div className="col-span-full flex gap-3">
              <Button type="submit" loading={busy}>{editId ? 'Update Category' : 'Save Category'}</Button>
              <Button variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        </SectionCard>
      )}

      {loading ? <StateBanner tone="loading" message="Loading categories..." /> : categories.length === 0 ? <StateBanner tone="empty" message="No categories found." /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <SectionCard key={cat._id} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-2xl">{cat.icon || '📁'}</span>
                <div>
                  <p className="font-extrabold text-blue-900">{cat.name}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <StatusBadge tone={cat.isActive ? 'success' : 'danger'}>{cat.isActive ? 'Active' : 'Hidden'}</StatusBadge>
                    {cat.isArchived && <StatusBadge tone="warning">Archived</StatusBadge>}
                  </div>
                </div>
              </div>
              <p className="text-slate-600 text-sm line-clamp-2 min-h-[40px]">{cat.description || 'No description provided.'}</p>
              <div className="flex gap-2 pt-3 border-t border-slate-100 mt-auto">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => { setEditId(cat._id); setForm({ name: cat.name, description: cat.description, icon: cat.icon || '', isArchived: Boolean(cat.isArchived) }); setShowForm(true); }}>Edit</Button>
                <Button variant="danger" size="sm" className="flex-1" onClick={() => setPendingDelete(cat)}>Delete</Button>
              </div>
            </SectionCard>
          ))}
        </div>
      )}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Category" message={`Delete category "${pendingDelete?.name || ''}"? This cannot be undone.`} confirmLabel="Delete" loading={busy} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
