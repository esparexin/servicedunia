'use client';

import { useState } from 'react';
import type { CommonProblemPresetDto, DeviceBrandDto } from '@servicedunia/contracts';
import {
  adminCreateService,
  adminDeleteService,
  adminGetCategories,
  adminGetServices,
  adminToggleServicePopular,
  adminUpdateService,
  adminUpdateServiceStatus,
  type Category,
  type ContentStatus,
  type Service,
} from '@/lib/api';
import { adminGetDeskBootstrap, adminListBrands } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ServiceFormPanel } from './ServiceFormPanel';
import {
  buildServicePayload,
  EMPTY_SERVICE_FORM,
  toServiceFormValues,
  type ServiceFormValues,
} from './serviceFormHelpers';

export function ServiceManagerPanel() {
  const { token, admin } = useAdminAuth();
  const isSuperAdmin = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState<ServiceFormValues>(EMPTY_SERVICE_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);
  const { busy, notice, setNotice, clearNotice, runMutation } = useMutationFeedback();

  const { data, loading, error, reload } = useAsyncResource(
    async () => {
      const [sRes, cRes, bRes, dRes] = await Promise.all([
        adminGetServices(token || ''), adminGetCategories(token || ''), adminListBrands(token || ''), adminGetDeskBootstrap(token || ''),
      ]);
      return { services: sRes.data, categories: cRes.data, brands: bRes.data, symptomPresets: dRes.data.config.commonProblemPresets || [] };
    },
    { services: [] as Service[], categories: [] as Category[], brands: [] as DeviceBrandDto[], symptomPresets: [] as CommonProblemPresetDto[] },
    [token],
    Boolean(token),
  );

  const resetForm = () => { setForm(EMPTY_SERVICE_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const payload = buildServicePayload(form, isSuperAdmin);
    const saved = await runMutation(() => (editId ? adminUpdateService(token, editId, payload) : adminCreateService(token, payload)), `Service ${editId ? 'updated' : 'saved as Draft'}.`);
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
      header: 'Status & Visibility',
      render: (s) => {
        const status: ContentStatus = s.status || (s.isArchived ? 'ARCHIVED' : s.isActive === false ? 'DRAFT' : 'PUBLISHED');
        return (
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
            {isSuperAdmin && (
              <>
                <Button size="sm" variant="ghost" onClick={() => runMutation(() => adminUpdateServiceStatus(token || '', s._id, status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'), 'Publication status updated.').then((ok) => ok && reload())}>
                  {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => runMutation(() => adminToggleServicePopular(token || '', s._id), 'Popularity updated.').then((ok) => ok && reload())}>
                  {s.isPopular ? 'Popular' : 'Set Popular'}
                </Button>
              </>
            )}
          </div>
        );
      },
    },
    { key: 'price', header: 'Price', render: (s) => <span className="text-slate-700 font-medium">{s.price || 'Not set'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => {
        const status: ContentStatus = s.status || (s.isArchived ? 'ARCHIVED' : s.isActive === false ? 'DRAFT' : 'PUBLISHED');
        const canEdit = isSuperAdmin || status === 'DRAFT';
        return (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" disabled={!canEdit} onClick={() => {
              setForm(toServiceFormValues(s, status));
              setEditId(s._id);
              setShowForm(true);
            }}>Edit</Button>
            <Button variant="danger" size="sm" disabled={!canEdit} onClick={() => setPendingDelete(s)}>Delete</Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Manage Services</h1>
          <p className="text-slate-600 text-sm">New services save as Draft by default. Only Super Admin may publish, archive, or edit live services.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>{showForm ? 'Cancel' : '+ Add Service'}</Button>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && <SearchFilterBar query={searchTerm} onQueryChange={setSearchTerm} placeholder="Search services..." searchLabel="Search services" />}
      {showForm && token && (
        <ServiceFormPanel token={token} isSuperAdmin={isSuperAdmin} editId={editId} categories={data.categories} brands={data.brands} symptomPresets={data.symptomPresets} form={form} onChange={setForm} onSubmit={handleSubmit} onCancel={resetForm} saving={busy} onUploadError={(msg) => setNotice({ tone: 'error', message: msg })} />
      )}
      {loading ? <StateBanner tone="loading" message="Loading services..." /> : <DataTable caption="Services catalog" columns={columns} rows={filtered} rowKey={(s) => s._id} emptyMessage="No services found." />}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Service" message={`Delete service "${pendingDelete?.title || ''}"?`} confirmLabel="Delete" loading={busy} onConfirm={() => { if (!pendingDelete || !token) return; runMutation(() => adminDeleteService(token, pendingDelete._id), 'Service deleted.').then((ok) => { if (ok) { setPendingDelete(null); reload(); } }); }} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
