'use client';

import { useState } from 'react';
import {
  adminCreateService,
  adminDeleteService,
  adminGetCategories,
  adminGetServices,
  adminToggleServiceActive,
  adminToggleServicePopular,
  adminUpdateService,
  type Category,
  type Service,
} from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EMPTY_SERVICE_FORM, ServiceFormPanel, type ServiceFormValues } from './ServiceFormPanel';

function buildServicePayload(form: ServiceFormValues) {
  return {
    title: form.title,
    categoryId: form.categoryId,
    shortDescription: form.shortDescription,
    description: form.description,
    price: form.price,
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
    isPopular: form.isPopular,
    isArchived: form.isArchived,
    location: { city: form.city, state: form.state },
    faqItems: form.faqItems,
    ...(form.imageUrl && form.imagePublicId ? { image: { public_id: form.imagePublicId, secure_url: form.imageUrl } } : {}),
  };
}

export function ServiceManagerPanel() {
  const { token } = useAdminAuth();
  const [form, setForm] = useState<ServiceFormValues>(EMPTY_SERVICE_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);
  const { busy, notice, setNotice, clearNotice, runMutation } = useMutationFeedback();

  const { data, loading, error, reload } = useAsyncResource(
    async () => {
      const [sRes, cRes] = await Promise.all([adminGetServices(token || ''), adminGetCategories(token || '')]);
      return { services: sRes.data, categories: cRes.data };
    },
    { services: [] as Service[], categories: [] as Category[] },
    [token],
    Boolean(token),
  );

  const resetForm = () => { setForm(EMPTY_SERVICE_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const payload = buildServicePayload(form);
    const saved = await runMutation(() => (editId ? adminUpdateService(token, editId, payload) : adminCreateService(token, payload)), `Service ${editId ? 'updated' : 'created'} successfully.`);
    if (saved) { resetForm(); reload(); }
  };

  const filtered = data.services.filter((s) => s.title.toLowerCase().includes(searchTerm.toLowerCase()));

  const columns: Array<TableColumn<Service>> = [
    {
      key: 'title',
      header: 'Service Details',
      render: (s) => {
        const cat = typeof s.category === 'object' ? s.category : null;
        return <div><p className="font-bold text-blue-900">{s.title}</p><p className="text-xs text-slate-500">{cat?.name || 'Uncategorized'}</p></div>;
      },
    },
    {
      key: 'flags',
      header: 'Status & Archive',
      render: (s) => (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => runMutation(() => adminToggleServiceActive(token || '', s._id), 'Visibility updated.').then((ok) => ok && reload())} className="cursor-pointer">
            <StatusBadge tone={s.isActive ? 'success' : 'neutral'}>{s.isActive ? 'Active' : 'Hidden'}</StatusBadge>
          </button>
          <button type="button" onClick={() => runMutation(() => adminToggleServicePopular(token || '', s._id), 'Popularity updated.').then((ok) => ok && reload())} className="cursor-pointer">
            <StatusBadge tone={s.isPopular ? 'accent' : 'neutral'}>{s.isPopular ? 'Popular' : 'Regular'}</StatusBadge>
          </button>
          {s.isArchived && <StatusBadge tone="warning">Archived</StatusBadge>}
        </div>
      ),
    },
    { key: 'price', header: 'Price', render: (s) => <span className="text-slate-700 font-medium">{s.price || 'Not set'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => {
            const catId = typeof s.category === 'object' ? s.category._id : s.category;
            setForm({ title: s.title, categoryId: catId, shortDescription: s.shortDescription || '', description: s.description || '', price: s.price || '', seoTitle: s.seoTitle || '', seoDescription: s.seoDescription || '', city: s.location?.city || 'Macherla', state: s.location?.state || 'Andhra Pradesh', isPopular: s.isPopular, isArchived: Boolean(s.isArchived), imageUrl: s.image?.secure_url || '', imagePublicId: s.image?.public_id || '', faqItems: s.faqItems || [] });
            setEditId(s._id);
            setShowForm(true);
          }}>Edit</Button>
          <Button variant="danger" size="sm" onClick={() => setPendingDelete(s)}>Delete</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Manage Services</h1>
          <p className="text-slate-600 text-sm">Manage service offerings, FAQs, images, SEO, and archived items.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>{showForm ? 'Cancel' : '+ Add Service'}</Button>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && <SearchFilterBar query={searchTerm} onQueryChange={setSearchTerm} placeholder="Search services..." searchLabel="Search services" />}
      {showForm && token && (
        <ServiceFormPanel token={token} editId={editId} categories={data.categories} form={form} onChange={setForm} onSubmit={handleSubmit} onCancel={resetForm} saving={busy} onUploadError={(msg) => setNotice({ tone: 'error', message: msg })} />
      )}
      {loading ? <StateBanner tone="loading" message="Loading services..." /> : <DataTable caption="Services catalog" columns={columns} rows={filtered} rowKey={(s) => s._id} emptyMessage="No services found." />}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Service" message={`Delete service "${pendingDelete?.title || ''}"?`} confirmLabel="Delete" loading={busy} onConfirm={() => { if (!pendingDelete || !token) return; runMutation(() => adminDeleteService(token, pendingDelete._id), 'Service deleted.').then((ok) => { if (ok) { setPendingDelete(null); reload(); } }); }} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
