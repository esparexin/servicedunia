'use client';

import { useState, type FormEvent } from 'react';
import { CONTENT_STATUS, PERMISSIONS, UPGRADE_COMPATIBILITY_LABELS, type ContentStatus, type DeviceBrandDto, type DeviceModelDto, type ServiceDto } from '@servicedunia/contracts';
import { adminGetServices, EMPTY_PAGINATION } from '@/lib/api';
import { adminBulkUpdateModelsStatus, adminCreateModel, adminListBrands, adminListModels, adminUpdateModel, adminUpdateModelStatus } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatBulkPublicationNotice } from '@/components/admin/BulkPublicationBar';
import { PublicationToolbar } from '@/components/admin/PublicationToolbar';
import { Button } from '@/components/ui/Button';
import { CloseIcon, PlusIcon } from '@/components/ui/Icons';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DeviceModelForm } from './DeviceModelForm';
import { buildModelSubmitPayload, EMPTY_MODEL_FORM, toModelFormValues, type ModelFormValues } from './deviceModelFormHelpers';

export function DeviceModelManagerSection({ token, canWrite = true, isSuperAdmin }: { token: string; canWrite?: boolean; isSuperAdmin: boolean }) {
  const { can } = useAdminAuth();
  const canReadServices = can(PERMISSIONS.CMS_SERVICES_READ);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ModelFormValues>(EMPTY_MODEL_FORM);
  const { busy, notice, fieldErrors, setNotice, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' }, initialLimit: 10, initialSortBy: 'modelName', initialSortOrder: 'asc' });
  const sel = useBulkSelection();

  const refsRes = useAsyncResource(
    async (signal) => {
      const [bRes, sRes] = await Promise.all([
        adminListBrands(token, { page: 1, limit: 100 }, signal),
        canReadServices ? adminGetServices(token, { page: 1, limit: 100 }, signal) : Promise.resolve({ data: { items: [] as ServiceDto[] } }),
      ]);
      return { brands: bRes.data.items || [], services: sRes.data.items || [] };
    },
    { brands: [] as DeviceBrandDto[], services: [] as ServiceDto[] },
    [token],
    Boolean(token),
  );
  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) => adminListModels(token, { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal).then((r) => r.data),
    { items: [] as DeviceModelDto[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );
  const models = data.items;

  const resetForm = () => { setForm(EMPTY_MODEL_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = buildModelSubmitPayload(form, isSuperAdmin, Boolean(editId));
    const saved = await runMutation(
      () => (editId ? adminUpdateModel(token, editId, payload) : adminCreateModel(token, payload)),
      `Model ${editId ? 'updated' : 'created as DRAFT'}.`,
    );
    if (saved) { resetForm(); reload(); }
  };

  const handleStatus = async (id: string, status: ContentStatus) => {
    const res = await runMutation(() => adminUpdateModelStatus(token, id, status), `Model moved to ${status}.`);
    if (res) reload();
  };

  const handleBulk = async (status: ContentStatus) => {
    if (sel.selectedIds.length === 0) return;
    const res = await runMutation(() => adminBulkUpdateModelsStatus(token, sel.selectedIds, status));
    if (res?.data) {
      setNotice({ tone: res.data.failed.length > 0 ? 'error' : 'success', message: formatBulkPublicationNotice(res.data) });
      sel.clearSelection();
      reload();
    }
  };

  const addModelBtn = canWrite ? (
    <Button
      size="sm" variant={showForm ? 'ghost' : 'accent'} iconOnly
      aria-label={showForm ? 'Close add repair model form' : 'Add draft repair model'} aria-expanded={showForm}
      onClick={() => (showForm ? resetForm() : setShowForm(true))}
      icon={showForm ? <CloseIcon /> : <PlusIcon />}
    />
  ) : null;

  return (
    <section className="space-y-2.5">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {showForm && canWrite && (
        <DeviceModelForm
          brands={refsRes.data.brands} services={refsRes.data.services} editId={editId} isSuperAdmin={isSuperAdmin}
          form={form} fieldErrors={fieldErrors} saving={busy} onChange={setForm} onSubmit={handleSubmit} onCancel={resetForm}
        />
      )}
      <PublicationToolbar
        token={token} entityType="DEVICE_MODEL" isSuperAdmin={isSuperAdmin} pq={pq} sel={sel} statusKey="status"
        searchPlaceholder="Search repair model, code (A2337, G8)..." searchLabel="Search repair device models" pageIds={models.map((m) => m._id)} busy={busy}
        showAuditButton={false} trailingAction={addModelBtn} onBulkUpdate={handleBulk}
      />
      {initialLoading ? <StateBanner tone="loading" message="Loading repair device models..." /> : models.length === 0 ? <StateBanner tone="empty" message="No repair device models found." /> : (
        <ul className={`divide-y divide-[var(--brand-border)] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl ${loading ? 'opacity-60 transition-opacity' : ''}`}>
          {models.map((m) => {
            const brandName = typeof m.brand === 'string' ? m.brand : m.brand?.name || '';
            const canEdit = canWrite && (isSuperAdmin || m.status === CONTENT_STATUS.DRAFT);
            return (
              <li key={m._id} className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-start gap-2 min-w-0">
                  {isSuperAdmin && <input type="checkbox" aria-label={`Select ${m.modelName}`} checked={sel.isSelected(m._id)} onChange={() => sel.toggleId(m._id)} className="mt-1 cursor-pointer" />}
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--brand-text)] text-sm">
                      {brandName ? `${brandName} · ` : ''}{m.modelName} <span className="font-normal text-xs text-[var(--brand-muted)]">({m.modelFamily})</span>
                    </p>
                    <p className="text-[var(--brand-muted)]">
                      {m.modelIdentifiers.join(', ') || 'No model code'} · RAM: {UPGRADE_COMPATIBILITY_LABELS[m.ramCompatibility]} · SSD: {UPGRADE_COMPATIBILITY_LABELS[m.storageCompatibility]}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <StatusBadge tone={m.status === 'PUBLISHED' ? 'success' : m.status === 'ARCHIVED' ? 'warning' : 'neutral'}>{m.status}</StatusBadge>
                  {canWrite && (
                    <Button size="sm" variant="secondary" disabled={!canEdit} onClick={() => { setEditId(m._id); setForm(toModelFormValues(m)); setShowForm(true); }}>Edit</Button>
                  )}
                  {isSuperAdmin && (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => handleStatus(m._id, m.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}>
                        {m.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </Button>
                      {m.status !== 'ARCHIVED' && (
                        <Button size="sm" variant="ghost" onClick={() => handleStatus(m._id, 'ARCHIVED')}>Archive</Button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!initialLoading && <PaginationBar {...data.pagination} onPageChange={(p) => { sel.clearSelection(); pq.setPage(p); }} onLimitChange={(l) => { sel.clearSelection(); pq.setLimit(l); }} />}
    </section>
  );
}
