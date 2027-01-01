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
import { Button, ChoiceChip } from '@/components/ui/Button';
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
  const initialDt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP;
  const formatFamilies = (dt: DeviceType) =>
    (brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', ');
  const [expanded, setExpanded] = useState(false);
  const [deviceType, setDeviceType] = useState<DeviceType>(initialDt);
  const [familiesText, setFamiliesText] = useState(() => formatFamilies(initialDt));

  const toggleExpand = () => {
    const dt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP;
    setDeviceType(dt);
    setFamiliesText(formatFamilies(dt));
    setExpanded((prev) => !prev);
  };

  const handleSave = async () => {
    const kept = (brand.modelFamilies || []).filter((mf) => mf.deviceType !== deviceType);
    const added = familiesText.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name, deviceType }));
    await onSaveFamilies(brand, [...kept, ...added]);
    setExpanded(false);
  };

  const statusTone =
    brand.publicStatus === CONTENT_STATUS.PUBLISHED
      ? 'bg-[var(--brand-success-bg)] text-[var(--brand-success)]'
      : 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]';
  const statusLabel =
    brand.publicStatus === CONTENT_STATUS.PUBLISHED ? 'Live' : brand.publicStatus === CONTENT_STATUS.ARCHIVED ? 'Archived' : 'Draft';

  return (
    <div className="p-3 text-sm">
      <div className="flex items-center gap-2.5">
        {isSuperAdmin && onToggleSelect && (
          <input
            type="checkbox"
            aria-label={`Select ${brand.name}`}
            checked={Boolean(selected)}
            onChange={onToggleSelect}
            className="w-4 h-4 accent-[var(--brand-primary)] shrink-0 cursor-pointer"
          />
        )}
        <button
          type="button"
          onClick={toggleExpand}
          aria-expanded={expanded}
          className="sd-compact flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer rounded-lg py-0.5 focus-visible:outline-none"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--brand-text)] truncate">{brand.name}</span>
              <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${statusTone}`}>{statusLabel}</span>
            </div>
            <p className="text-xs text-[var(--brand-muted)] truncate">{brand.deviceTypes.map((dt) => dt.replace(/_/g, ' ')).join(', ')}</p>
          </div>
          <svg
            className={`w-4 h-4 text-[var(--brand-muted)] shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-[var(--brand-border-subtle)] space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-[var(--brand-muted)] mr-1">Website:</span>
            {([
              [CONTENT_STATUS.DRAFT, 'Draft'],
              [CONTENT_STATUS.PUBLISHED, 'Live'],
              [CONTENT_STATUS.ARCHIVED, 'Archived'],
            ] as const).map(([status, label]) => (
              <ChoiceChip
                key={status}
                selected={brand.publicStatus === status}
                disabled={!isSuperAdmin || busy}
                onClick={() => {
                  if (brand.publicStatus !== status) onChangePublic(brand, status);
                }}
              >
                {label}
              </ChoiceChip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-[var(--brand-muted)] mr-1">Desk:</span>
            <ChoiceChip selected={brand.deskEnabled} disabled={!isSuperAdmin || busy} onClick={() => !brand.deskEnabled && onToggleDesk(brand)}>
              Shown
            </ChoiceChip>
            <ChoiceChip selected={!brand.deskEnabled} disabled={!isSuperAdmin || busy} onClick={() => brand.deskEnabled && onToggleDesk(brand)}>
              Hidden
            </ChoiceChip>
          </div>
          {isSuperAdmin && (
            <div className="flex flex-wrap items-end gap-2">
              <select aria-label={`Device type for ${brand.name} models`} value={deviceType} onChange={(e) => {
                const dt = e.target.value as DeviceType;
                setDeviceType(dt);
                setFamiliesText(formatFamilies(dt));
              }} className="sd-compact min-h-[36px] bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold">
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