'use client';

import { useState, type FormEvent } from 'react';
import { CONTENT_STATUS, DEVICE_TYPES, type ContentStatus, type DeviceBrandDto, type DeviceBrandModelFamilyDto, type DeviceType } from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminBulkUpdateBrandsStatus, adminCreateBrand, adminListBrands, adminUpdateBrand, adminUpdateBrandPublicStatus } from '@/lib/operations-api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { formatBulkPublicationNotice } from '@/components/admin/BulkPublicationBar';
import { PublicationToolbar } from '@/components/admin/PublicationToolbar';
import { Button, ChoiceChip } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { BrandRegistryRow } from './BrandRegistryRow';

const ALL_TYPES = Object.values(DEVICE_TYPES);

export function BrandManagerSection({ token, isSuperAdmin, onChanged }: { token: string; isSuperAdmin: boolean; onChanged: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [hasDirtyModels, setHasDirtyModels] = useState(false);
  const [name, setName] = useState('');
  const [familiesText, setFamiliesText] = useState('');
  const [types, setTypes] = useState<DeviceType[]>([DEVICE_TYPES.LAPTOP]);
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(hasDirtyModels);
  const { busy, notice, setNotice, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { publicStatus: 'all' }, initialSortBy: 'sortOrder', initialSortOrder: 'asc' });
  const sel = useBulkSelection();

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) => adminListBrands(token, { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, publicStatus: pq.filters.publicStatus, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal).then((res) => res.data),
    { items: [] as DeviceBrandDto[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.publicStatus, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );
  const brands = data.items;

  const toggleType = (dt: DeviceType) =>
    setTypes((prev) => (prev.includes(dt) ? prev.filter((t) => t !== dt) : [...prev, dt]));

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const dt = types[0] || DEVICE_TYPES.LAPTOP;
    const modelFamilies = familiesText.split(',').map((s) => s.trim()).filter(Boolean).map((item) => ({ name: item, deviceType: dt }));
    const res = await runMutation(
      () => adminCreateBrand(token, { name, deviceTypes: types, modelFamilies, deskEnabled: true, publicStatus: CONTENT_STATUS.DRAFT, sortOrder: 100 }),
      'Brand registered in centralized registry.',
    );
    if (res) { setName(''); setFamiliesText(''); setShowAdd(false); reload(); onChanged(); }
  };

  const toggleDesk = async (b: DeviceBrandDto) => {
    if (await runMutation(() => adminUpdateBrand(token, b._id, { deskEnabled: !b.deskEnabled }), 'Desk brand availability updated.')) { reload(); onChanged(); }
  };

  const changePublic = async (b: DeviceBrandDto, nextStatus: ContentStatus) => {
    if (await runMutation(() => adminUpdateBrandPublicStatus(token, b._id, nextStatus), 'Public website brand status updated.')) { reload(); onChanged(); }
  };

  const saveFamilies = async (b: DeviceBrandDto, modelFamilies: DeviceBrandModelFamilyDto[]) => {
    if (await runMutation(() => adminUpdateBrand(token, b._id, { modelFamilies }), 'Brand model families updated.')) { setHasDirtyModels(false); reload(); onChanged(); return true; }
    return false;
  };

  const toggleExpandedBrand = (id: string) => guardAction(() => { setHasDirtyModels(false); setExpandedId(expandedId === id ? null : id); });

  const handleBulk = async (status: ContentStatus) => {
    const res = await runMutation(() => adminBulkUpdateBrandsStatus(token, sel.selectedIds, status));
    if (res?.data) { setNotice({ tone: res.data.failed.length > 0 ? 'error' : 'success', message: formatBulkPublicationNotice(res.data) }); sel.clearSelection(); reload(); onChanged(); }
  };

  const resetForPage = (fn: () => void) => guardAction(() => { setHasDirtyModels(false); setExpandedId(null); sel.clearSelection(); fn(); });
  const brandCountLabel = `${data.pagination.total} ${data.pagination.total === 1 ? 'brand' : 'brands'}`;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[var(--brand-muted)]">{brandCountLabel}</p>
        {isSuperAdmin && (
          <Button
            size="sm" variant={showAdd ? 'ghost' : 'accent'} iconOnly
            aria-label={showAdd ? 'Close add brand form' : 'Add brand'} aria-expanded={showAdd}
            onClick={() => setShowAdd((v) => !v)}
            icon={
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                {showAdd
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14M5 12h14" />}
              </svg>
            }
          />
        )}
      </div>
      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {showAdd && isSuperAdmin && (
        <form onSubmit={handleAdd} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Brand Name" required placeholder="e.g. Framework" value={name} onChange={(e) => setName(e.target.value)} />
            <FormInput label="Model Families (optional)" placeholder="e.g. Inspiron, Latitude" value={familiesText} onChange={(e) => setFamiliesText(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[var(--brand-text)]">Applicable Device Types</p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_TYPES.map((dt) => (
                <ChoiceChip key={dt} selected={types.includes(dt)} onClick={() => toggleType(dt)}>
                  {dt.replace(/_/g, ' ')}
                </ChoiceChip>
              ))}
            </div>
          </div>
          <Button type="submit" size="sm" className="w-full sm:w-auto" loading={busy} disabled={types.length === 0}>Save Brand</Button>
        </form>
      )}

      <PublicationToolbar
        token={token} entityType="BRAND" isSuperAdmin={isSuperAdmin} pq={pq} sel={sel}
        statusKey="publicStatus" searchPlaceholder="Search brands or model families..."
        searchLabel="Search device brands" showAuditButton={false}
        pageIds={brands.map((b) => b._id)} busy={busy} onBulkUpdate={handleBulk}
      />
      {initialLoading ? <StateBanner tone="loading" message="Loading brand registry..." /> : brands.length === 0 ? <StateBanner tone="empty" message="No matching brands found." /> : (
        <div aria-busy={loading} className={`divide-y divide-[var(--brand-border)] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl transition-opacity ${loading ? 'opacity-70' : ''}`}>
          {brands.map((b) => (
            <BrandRegistryRow
              key={b._id} brand={b} isSuperAdmin={isSuperAdmin} busy={busy} expanded={expandedId === b._id}
              selected={sel.isSelected(b._id)} onToggleExpand={() => toggleExpandedBrand(b._id)}
              onGuardAction={guardAction} onDirtyChange={setHasDirtyModels} onToggleSelect={() => sel.toggleId(b._id)}
              onToggleDesk={toggleDesk} onChangePublic={changePublic} onSaveFamilies={saveFamilies}
            />
          ))}
        </div>
      )}
      {!initialLoading && <PaginationBar {...data.pagination} onPageChange={(p) => resetForPage(() => pq.setPage(p))} onLimitChange={(l) => resetForPage(() => pq.setLimit(l))} itemLabel="brands" />}
      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Model Changes" message="You have unsaved model family edits. Discard them?" confirmLabel="Discard" danger loading={false} onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </section>
  );
}