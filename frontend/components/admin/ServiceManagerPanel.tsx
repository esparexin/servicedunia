'use client';

import { useState } from 'react';
import { PERMISSIONS, type CommonProblemPresetDto, type ContentStatus, type DeviceBrandDto } from '@servicedunia/contracts';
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
import { adminGetSharedRepairOptions } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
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
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.CMS_SERVICES_READ);
  const canWrite = can(PERMISSIONS.CMS_SERVICES_WRITE);
  const canPublish = can(PERMISSIONS.CMS_SERVICES_PUBLISH);
  const [form, setForm] = useState<ServiceFormValues>(EMPTY_SERVICE_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });
  const sel = useBulkSelection();
  const isDirty = showForm && Boolean(form.title || form.description || form.shortDescription);
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    async (signal) => {
      const [sRes, cRes, dRes] = await Promise.all([
        adminGetServices(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal),
        adminGetCategories(token || '', { limit: 100 }, signal),
        adminGetSharedRepairOptions(token || '', signal),
      ]);
      return {
        services: sRes.data.items,
        pagination: sRes.data.pagination,
        categories: cRes.data.items,
        brands: dRes.data.brands,
        symptomPresets: dRes.data.commonProblemPresets || [],
      };
    },
    { services: [] as Service[], pagination: EMPTY_PAGINATION as PaginationMeta, categories: [] as Category[], brands: [] as DeviceBrandDto[], symptomPresets: [] as CommonProblemPresetDto[] },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status, pq.sortBy, pq.sortOrder],
    Boolean(token) && canRead,
  );

  const resetForm = () => { setForm(EMPTY_SERVICE_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !canWrite) return;
    const payload = buildServicePayload(form, canPublish);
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
    <PermissionGate anyOf={[PERMISSIONS.CMS_SERVICES_READ]}>
    <div className="space-y-3.5">
      <PageHeader
        title="Services"
        action={canWrite ? <Button size="sm" variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? guardAction(resetForm) : setShowForm(true))}>{showForm ? 'Cancel' : '+ Add Service'}</Button> : undefined}
      />

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && token && (
        <PublicationToolbar
          token={token} entityType="SERVICE" isSuperAdmin={canPublish} pq={pq} sel={sel} statusKey="status"
          searchPlaceholder="Search services..." searchLabel="Search services" pageIds={pageIds} busy={busy} onBulkUpdate={handleBulk}
        />
      )}
      {showForm && canWrite && token && (
        <ServiceFormPanel
          token={token} isSuperAdmin={canPublish} editId={editId} categories={data.categories} brands={data.brands}
          symptomPresets={data.symptomPresets} form={form} fieldErrors={fieldErrors} onClearError={clearFieldError}
          onChange={setForm} onSubmit={handleSubmit} onCancel={() => guardAction(resetForm)} saving={busy}
          onUploadError={(msg) => setNotice({ tone: 'error', message: msg })}
        />
      )}
      {initialLoading ? <StateBanner tone="loading" message="Loading services..." /> : (
        <ServiceTableSection
          services={data.services}
          pagination={data.pagination}
          loading={loading}
          isSuperAdmin={canPublish}
          canWrite={canWrite}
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
    </PermissionGate>
  );
}
