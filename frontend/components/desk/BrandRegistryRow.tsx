'use client';

import { useState } from 'react';
import {
  CONTENT_STATUS,
  DEVICE_TYPES,
  type ContentStatus,
  type DeviceBrandDto,
  type DeviceBrandModelFamilyDto,
  type DeviceType,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';

export function BrandRegistryRow({
  brand,
  isSuperAdmin,
  busy,
  selected,
  onToggleSelect,
  onToggleDesk,
  onChangePublic,
  onSaveFamilies,
}: {
  brand: DeviceBrandDto;
  isSuperAdmin: boolean;
  busy: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onToggleDesk: (b: DeviceBrandDto) => void;
  onChangePublic: (b: DeviceBrandDto, status: ContentStatus) => void;
  onSaveFamilies: (b: DeviceBrandDto, modelFamilies: DeviceBrandModelFamilyDto[]) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [deviceType, setDeviceType] = useState<DeviceType>(brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP);
  const [familiesText, setFamiliesText] = useState('');

  const openEditor = () => {
    const dt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP;
    setDeviceType(dt);
    setFamiliesText((brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', '));
    setEditing((prev) => !prev);
  };

  const handleSave = async () => {
    const kept = (brand.modelFamilies || []).filter((mf) => mf.deviceType !== deviceType);
    const added = familiesText.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name, deviceType }));
    await onSaveFamilies(brand, [...kept, ...added]);
    setEditing(false);
  };

  return (
    <div className="p-3.5 space-y-2 text-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          {isSuperAdmin && onToggleSelect && (
            <input type="checkbox" aria-label={`Select ${brand.name}`} checked={Boolean(selected)} onChange={onToggleSelect} className="mt-1" />
          )}
          <div>
            <p className="font-semibold text-[var(--brand-text)]">{brand.name}</p>
            <p className="text-xs text-[var(--brand-muted)]">{brand.deviceTypes.map((dt) => dt.replace(/_/g, ' ')).join(', ')}</p>
            {brand.modelFamilies && brand.modelFamilies.length > 0 && (
              <p className="text-xs text-slate-600 mt-0.5">Families: {brand.modelFamilies.map((mf) => mf.name).join(', ')}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isSuperAdmin && <Button size="sm" variant="ghost" disabled={busy} onClick={openEditor}>{editing ? 'Close' : 'Models'}</Button>}
          <Button size="sm" variant={brand.deskEnabled ? 'success' : 'ghost'} disabled={!isSuperAdmin || busy} onClick={() => onToggleDesk(brand)}>
            {brand.deskEnabled ? 'Desk: Active' : 'Desk: Hidden'}
          </Button>
          <select aria-label={`Public status for ${brand.name}`} disabled={!isSuperAdmin || busy} value={brand.publicStatus} onChange={(e) => onChangePublic(brand, e.target.value as ContentStatus)} className="min-h-[36px] bg-slate-50 border border-[var(--brand-border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold">
            <option value={CONTENT_STATUS.DRAFT}>Public: DRAFT</option>
            <option value={CONTENT_STATUS.PUBLISHED}>Public: PUBLISHED</option>
            <option value={CONTENT_STATUS.ARCHIVED}>Public: ARCHIVED</option>
          </select>
        </div>
      </div>
      {editing && isSuperAdmin && (
        <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-100">
          <select aria-label={`Device type for ${brand.name} models`} value={deviceType} onChange={(e) => {
            const dt = e.target.value as DeviceType;
            setDeviceType(dt);
            setFamiliesText((brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', '));
          }} className="min-h-[36px] bg-slate-50 border border-[var(--brand-border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold">
            {brand.deviceTypes.map((dt) => <option key={dt} value={dt}>{dt.replace(/_/g, ' ')}</option>)}
          </select>
          <div className="w-full sm:flex-1 sm:min-w-[180px]"><FormInput label="Families (comma-separated)" value={familiesText} onChange={(e) => setFamiliesText(e.target.value)} /></div>
          <Button size="sm" loading={busy} onClick={handleSave}>Save Models</Button>
        </div>
      )}
    </div>
  );
}