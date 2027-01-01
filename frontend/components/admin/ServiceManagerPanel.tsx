'use client';

import { useState } from 'react';
import type { CommonProblemPresetDto, ContentStatus, DeviceBrandDto } from '@servicedunia/contracts';
import {
  adminBulkUpdateServicesStatus,
  adminCreateService,
  adminDeleteService,
  adminGetCategories,
  adminGetServices,
  adminToggleServicePopular,
  adminUpdateService,
  adminUpdateServiceStatus,
  EMPTY_PAGINATION,
  type Category,
  type PaginationMeta,
  type Service,
} from '@/lib/api';
import { adminGetDeskBootstrap } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { formatBulkPublicationNotice } from './BulkPublicationBar';
import { PublicationToolbar } from './PublicationToolbar';
import { ServiceFormPanel } from './ServiceFormPanel';
import { ServiceTableSection } from './ServiceTableSection';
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
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });
  const sel = useBulkSelection();
  const isDirty = showForm && Boolean(form.title || form.description || form.shortDescription);
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  const { data, loading, error, reload } = useAsyncResource(
    async () => {
      const [sRes, cRes, dRes] = await Promise.all([
        adminGetServices(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status, sortBy: pq.sortBy, sortOrder: pq.sortOrder }),
        adminGetCategories(token || '', { limit: 100 }),
        adminGetDeskBootstrap(token || ''),
      ]);
      return {
        services: sRes.data.items,
        pagination: sRes.data.pagination,
        categories: cRes.data.items,
        brands: dRes.data.brands,
        symptomPresets: dRes.data.config.commonProblemPresets || [],
      };
    },
    { services: [] as Service[], pagination: EMPTY_PAGINATION as PaginationMeta, categories: [] as Category[], brands: [] as DeviceBrandDto[], symptomPresets: [] as CommonProblemPresetDto[] },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status, pq.sortBy, pq.sortOrder],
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

  const handleBulk = async (status: ContentStatus) => {
    if (!token || sel.selectedIds.length === 0) return;
    const res = await runMutation(() => adminBulkUpdateServicesStatus(token, sel.selectedIds, status));
    if (res?.data) {
      setNotice({ tone: res.data.failed.length > 0 ? 'error' : 'success', message: formatBulkPublicationNotice(res.data) });
      sel.clearSelection();
      reload();
    }
  };
  const pageIds = data.services.map((s) => s._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--brand-primary)]">Manage Services</h1>
          <p className="text-[var(--brand-muted)] text-sm">New services save as Draft by default. Only Super Admin may publish, archive, or edit live services.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? guardAction(resetForm) : setShowForm(true))}>{showForm ? 'Cancel' : '+ Add Service'}</Button>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && token && (
        <PublicationToolbar
          token={token} entityType="SERVICE" isSuperAdmin={isSuperAdmin} pq={pq} sel={sel} statusKey="status"
          searchPlaceholder="Search services..." searchLabel="Search services" pageIds={pageIds} busy={busy} onBulkUpdate={handleBulk}
        />
      )}
      {showForm && token && (
        <ServiceFormPanel
          token={token} isSuperAdmin={isSuperAdmin} editId={editId} categories={data.categories} brands={data.brands}
          symptomPresets={data.symptomPresets} form={form} fieldErrors={fieldErrors} onClearError={clearFieldError}
          onChange={setForm} onSubmit={handleSubmit} onCancel={() => guardAction(resetForm)} saving={busy}
          onUploadError={(msg) => setNotice({ tone: 'error', message: msg })}
        />
      )}
      {loading ? <StateBanner tone="loading" message="Loading services..." /> : (
        <ServiceTableSection
          services={data.services}
          pagination={data.pagination}
          isSuperAdmin={isSuperAdmin}
          isSelected={sel.isSelected}
          onToggleSelect={sel.toggleId}
          onPageChange={(p) => { sel.clearSelection(); pq.setPage(p); }}
          onLimitChange={(l) => { sel.clearSelection(); pq.setLimit(l); }}
          onToggleStatus={(s, next) => runMutation(() => adminUpdateServiceStatus(token || '', s._id, next), 'Publication status updated.').then((ok) => ok && reload())}
          onTogglePopular={(s) => runMutation(() => adminToggleServicePopular(token || '', s._id), 'Popularity updated.').then((ok) => ok && reload())}
          onEdit={(s, status) => { setForm(toServiceFormValues(s, status)); setEditId(s._id); setShowForm(true); }}
          onDelete={setPendingDelete}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)} title="Delete Service" message={`Delete service "${pendingDelete?.title || ''}"?`} confirmLabel="Delete" loading={busy}
        onConfirm={() => { if (!pendingDelete || !token) return; runMutation(() => adminDeleteService(token, pendingDelete._id), 'Service deleted.').then((ok) => { if (ok) { setPendingDelete(null); reload(); } }); }}
        onCancel={() => setPendingDelete(null)}
      />
      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Service" message="Discard unsaved service changes?" confirmLabel="Discard" loading={false} onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
  );
}
