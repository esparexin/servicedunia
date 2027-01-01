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
  const [expanded, setExpanded] = useState(false);
  const [deviceType, setDeviceType] = useState<DeviceType>(brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP);
  const [familiesText, setFamiliesText] = useState('');

  const toggleExpand = () => {
    const dt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP;
    setDeviceType(dt);
    setFamiliesText((brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', '));
    setExpanded((prev) => !prev);
  };

  const handleSave = async () => {
    const kept = (brand.modelFamilies || []).filter((mf) => mf.deviceType !== deviceType);
    const added = familiesText.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name, deviceType }));
    await onSaveFamilies(brand, [...kept, ...added]);
    setExpanded(false);
  };

  return (
    <div className="p-3 text-sm">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {isSuperAdmin && onToggleSelect && (
            <input type="checkbox" aria-label={`Select ${brand.name}`} checked={Boolean(selected)} onChange={onToggleSelect} className="shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--brand-text)] truncate">{brand.name}</span>
              <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${brand.publicStatus === CONTENT_STATUS.PUBLISHED ? 'bg-[var(--brand-success-bg)] text-[var(--brand-success)]' : 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]'}`}>
                {brand.publicStatus === CONTENT_STATUS.PUBLISHED ? 'Live' : brand.publicStatus === CONTENT_STATUS.ARCHIVED ? 'Archived' : 'Draft'}
              </span>
            </div>
            <p className="text-xs text-[var(--brand-muted)] truncate">{brand.deviceTypes.map((dt) => dt.replace(/_/g, ' ')).join(', ')}</p>
          </div>
        </div>
        <Button size="sm" variant={expanded ? 'secondary' : 'ghost'} aria-expanded={expanded} onClick={toggleExpand} className="shrink-0">
          {expanded ? 'Close ▴' : 'Manage ▾'}
        </Button>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-[var(--brand-border-subtle)] space-y-2.5 text-xs">
          {brand.modelFamilies && brand.modelFamilies.length > 0 && (
            <p className="text-[var(--brand-muted)]"><strong>Families:</strong> {brand.modelFamilies.map((mf) => mf.name).join(', ')}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant={brand.deskEnabled ? 'success' : 'ghost'} disabled={!isSuperAdmin || busy} onClick={() => onToggleDesk(brand)}>
              {brand.deskEnabled ? 'Desk: Active' : 'Desk: Hidden'}
            </Button>
            <select aria-label={`Public status for ${brand.name}`} disabled={!isSuperAdmin || busy} value={brand.publicStatus} onChange={(e) => onChangePublic(brand, e.target.value as ContentStatus)} className="min-h-[36px] bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--brand-text)]">
              <option value={CONTENT_STATUS.DRAFT}>Public: Draft</option>
              <option value={CONTENT_STATUS.PUBLISHED}>Public: Live</option>
              <option value={CONTENT_STATUS.ARCHIVED}>Public: Archived</option>
            </select>
          </div>
          {isSuperAdmin && (
            <div className="flex flex-wrap items-end gap-2">
              <select aria-label={`Device type for ${brand.name} models`} value={deviceType} onChange={(e) => {
                const dt = e.target.value as DeviceType;
                setDeviceType(dt);
                setFamiliesText((brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', '));
              }} className="min-h-[36px] bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold">
                {brand.deviceTypes.map((dt) => <option key={dt} value={dt}>{dt.replace(/_/g, ' ')}</option>)}
              </select>
              <div className="w-full sm:flex-1 sm:min-w-[180px]"><FormInput label="Model Families (comma-separated)" value={familiesText} onChange={(e) => setFamiliesText(e.target.value)} /></div>
              <Button size="sm" loading={busy} onClick={handleSave}>Save Models</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}