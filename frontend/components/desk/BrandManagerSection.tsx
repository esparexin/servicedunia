'use client';

import { useState, type FormEvent } from 'react';
import {
  CONTENT_STATUS,
  DEVICE_TYPES,
  type ContentStatus,
  type DeviceBrandDto,
  type DeviceType,
} from '@servicedunia/contracts';
import {
  adminCreateBrand,
  adminListBrands,
  adminUpdateBrand,
  adminUpdateBrandPublicStatus,
} from '@/lib/operations-api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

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
  const [types, setTypes] = useState<DeviceType[]>([DEVICE_TYPES.LAPTOP]);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();

  const { data: brands, loading, reload } = useAsyncResource<DeviceBrandDto[]>(
    () => adminListBrands(token).then((res) => res.data),
    [],
    [token],
    Boolean(token),
  );

  const toggleType = (dt: DeviceType) =>
    setTypes((prev) => (prev.includes(dt) ? prev.filter((t) => t !== dt) : [...prev, dt]));

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () => adminCreateBrand(token, { name, deviceTypes: types, deskEnabled: true, publicStatus: CONTENT_STATUS.DRAFT, sortOrder: 100 }),
      'Brand registered in centralized registry.',
    );
    if (res) { setName(''); reload(); onChanged(); }
  };

  const toggleDesk = async (b: DeviceBrandDto) => {
    const res = await runMutation(() => adminUpdateBrand(token, b._id, { deskEnabled: !b.deskEnabled }), 'Desk brand availability updated.');
    if (res) { reload(); onChanged(); }
  };

  const changePublic = async (b: DeviceBrandDto, nextStatus: ContentStatus) => {
    const res = await runMutation(() => adminUpdateBrandPublicStatus(token, b._id, nextStatus), 'Public website brand status updated.');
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <FormInput label="Add Device Brand" required placeholder="e.g. Framework" value={name} onChange={(e) => setName(e.target.value)} />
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

      {loading ? <StateBanner tone="loading" message="Loading brand registry..." /> : (
        <div className="divide-y divide-[var(--brand-border)] bg-white border border-[var(--brand-border)] rounded-xl">
          {brands.map((b) => (
            <div key={b._id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-semibold text-[var(--brand-text)]">{b.name}</p>
                <p className="text-xs text-[var(--brand-muted)]">{b.deviceTypes.join(', ')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Button size="sm" variant={b.deskEnabled ? 'accent' : 'ghost'} disabled={!isSuperAdmin || busy} onClick={() => toggleDesk(b)}>
                  {b.deskEnabled ? 'Desk: Active' : 'Desk: Hidden'}
                </Button>
                <select
                  aria-label={`Public status for ${b.name}`}
                  disabled={!isSuperAdmin || busy}
                  value={b.publicStatus}
                  onChange={(e) => changePublic(b, e.target.value as ContentStatus)}
                  className="bg-slate-50 border border-[var(--brand-border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value={CONTENT_STATUS.DRAFT}>Public: DRAFT</option>
                  <option value={CONTENT_STATUS.PUBLISHED}>Public: PUBLISHED</option>
                  <option value={CONTENT_STATUS.ARCHIVED}>Public: ARCHIVED</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
