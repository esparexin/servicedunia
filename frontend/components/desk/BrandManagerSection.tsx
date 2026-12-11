'use client';

import { useState, type FormEvent } from 'react';
import {
  CONTENT_STATUS,
  DEVICE_TYPES,
  type ContentStatus,
  type DeviceBrandDto,
  type DeviceBrandModelFamilyDto,
  type DeviceType,
} from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import {
  adminCreateBrand,
  adminListBrands,
  adminUpdateBrand,
  adminUpdateBrandPublicStatus,
} from '@/lib/operations-api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { BrandRegistryRow } from './BrandRegistryRow';

const ALL_TYPES = Object.values(DEVICE_TYPES);

export function BrandManagerSection({
  token,
  isSuperAdmin,
  onChanged,
}: {
  token: string;
  isSuperAdmin: boolean;
  onChanged: () => void;
}) {
  const [name, setName] = useState('');
  const [familiesText, setFamiliesText] = useState('');
  const [types, setTypes] = useState<DeviceType[]>([DEVICE_TYPES.LAPTOP]);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { publicStatus: 'all' } });

  const { data, loading, reload } = useAsyncResource(
    () => adminListBrands(token, { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, publicStatus: pq.filters.publicStatus }).then((res) => res.data),
    { items: [] as DeviceBrandDto[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.publicStatus],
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
    if (res) { setName(''); setFamiliesText(''); reload(); onChanged(); }
  };

  const toggleDesk = async (b: DeviceBrandDto) => {
    const res = await runMutation(() => adminUpdateBrand(token, b._id, { deskEnabled: !b.deskEnabled }), 'Desk brand availability updated.');
    if (res) { reload(); onChanged(); }
  };

  const changePublic = async (b: DeviceBrandDto, nextStatus: ContentStatus) => {
    const res = await runMutation(() => adminUpdateBrandPublicStatus(token, b._id, nextStatus), 'Public website brand status updated.');
    if (res) { reload(); onChanged(); }
  };

  const saveFamilies = async (b: DeviceBrandDto, modelFamilies: DeviceBrandModelFamilyDto[]) => {
    const res = await runMutation(() => adminUpdateBrand(token, b._id, { modelFamilies }), 'Brand model families updated.');
    if (res) { reload(); onChanged(); }
  };

  return (
    <section className="space-y-4 border-t border-[var(--brand-border)] pt-6">
      <div>
        <h2 className="text-lg font-bold text-[var(--brand-text)]">Centralized Brand Registry</h2>
        <p className="text-xs text-[var(--brand-muted)]">Service Desk availability and public website publication are independently controlled.</p>
      </div>
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {isSuperAdmin && (
        <form onSubmit={handleAdd} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <FormInput label="Add Device Brand" required placeholder="e.g. Framework" value={name} onChange={(e) => setName(e.target.value)} />
            <FormInput label="Model Families (optional)" placeholder="e.g. Inspiron, Latitude" value={familiesText} onChange={(e) => setFamiliesText(e.target.value)} />
            <Button type="submit" size="sm" loading={busy} disabled={types.length === 0}>+ Add Brand</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_TYPES.map((dt) => (
              <label key={dt} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={types.includes(dt)} onChange={() => toggleType(dt)} />
                <span>{dt.replace(/_/g, ' ')}</span>
              </label>
            ))}
          </div>
        </form>
      )}

      <SearchFilterBar query={pq.query} onQueryChange={pq.setQuery} placeholder="Search brands or model families..." searchLabel="Search device brands" />
      {loading ? <StateBanner tone="loading" message="Loading brand registry..." /> : brands.length === 0 ? <StateBanner tone="empty" message="No matching brands found." /> : (
        <div className="divide-y divide-[var(--brand-border)] bg-white border border-[var(--brand-border)] rounded-xl">
          {brands.map((b) => (
            <BrandRegistryRow key={b._id} brand={b} isSuperAdmin={isSuperAdmin} busy={busy} onToggleDesk={toggleDesk} onChangePublic={changePublic} onSaveFamilies={saveFamilies} />
          ))}
        </div>
      )}
      {!loading && <PaginationBar {...data.pagination} onPageChange={pq.setPage} onLimitChange={pq.setLimit} itemLabel="brands" />}
    </section>
  );
}