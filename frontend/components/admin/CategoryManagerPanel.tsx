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
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function CategoryManagerPanel() {
  const { token } = useAdminAuth();
  const [form, setForm] = useState({ name: '', description: '', icon: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data: categories, loading, error, reload } = useAsyncResource(
    () => adminGetCategories(token || '').then((res) => res.data),
    [] as Category[],
    [token],
    Boolean(token),
  );

  const resetForm = () => {
    setForm({ name: '', description: '', icon: '' });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setNotice(null);
    try {
      if (editId) await adminUpdateCategory(token, editId, form);
      else await adminCreateCategory(token, form);
      setNotice({ tone: 'success', message: `Category ${editId ? 'updated' : 'created'} successfully.` });
      resetForm();
      reload();
    } catch (err: unknown) {
      setNotice({ tone: 'error', message: err instanceof Error ? err.message : 'Failed to save category.' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!token || !pendingDelete) return;
    setSaving(true);
    try {
      await adminDeleteCategory(token, pendingDelete._id);
      setNotice({ tone: 'success', message: `Category "${pendingDelete.name}" deleted.` });
      setPendingDelete(null);
      reload();
    } catch (err: unknown) {
      setNotice({ tone: 'error', message: err instanceof Error ? err.message : 'Failed to delete category.' });
    } finally {
      setSaving(false);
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
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={() => setNotice(null)} />}

      {showForm && (
        <SectionCard>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <h2 className="col-span-full text-lg font-bold text-blue-900">
              {editId ? 'Edit Category' : 'Create New Category'}
            </h2>
            <FormInput label="Category Name" required placeholder="e.g. Laptop Repair" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            <FormInput label="Icon (Emoji)" placeholder="e.g. 💻" value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} />
            <div className="col-span-full">
              <FormInput label="Description" placeholder="Brief description of this category" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="col-span-full flex gap-3">
              <Button type="submit" loading={saving}>{editId ? 'Update Category' : 'Save Category'}</Button>
              <Button variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        </SectionCard>
      )}

      {loading ? (
        <StateBanner tone="loading" message="Loading categories..." />
      ) : categories.length === 0 ? (
        <StateBanner tone="empty" message="No categories found." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <SectionCard key={cat._id} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-2xl">{cat.icon || '📁'}</span>
                <div>
                  <p className="font-extrabold text-blue-900">{cat.name}</p>
                  <StatusBadge tone={cat.isActive ? 'success' : 'danger'}>{cat.isActive ? 'Active' : 'Hidden'}</StatusBadge>
                </div>
              </div>
              <p className="text-slate-600 text-sm line-clamp-2 min-h-[40px]">{cat.description || 'No description provided.'}</p>
              <div className="flex gap-2 pt-3 border-t border-slate-100 mt-auto">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => { setEditId(cat._id); setForm({ name: cat.name, description: cat.description, icon: cat.icon || '' }); setShowForm(true); }}>
                  Edit
                </Button>
                <Button variant="danger" size="sm" className="flex-1" onClick={() => setPendingDelete(cat)}>
                  Delete
                </Button>
              </div>
            </SectionCard>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Category"
        message={`Delete category "${pendingDelete?.name || ''}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={saving}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
