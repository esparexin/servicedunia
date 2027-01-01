'use client';

import { useState } from 'react';
import { CONTENT_STATUS, DEVICE_TYPES, type ContentStatus, type DeviceBrandDto, type DeviceBrandModelFamilyDto, type DeviceType } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';

const STATUS_META: Record<ContentStatus, { label: string; cls: string }> = {
  [CONTENT_STATUS.PUBLISHED]: { label: 'Live', cls: 'bg-[var(--brand-success-bg)] text-[var(--brand-success)]' },
  [CONTENT_STATUS.ARCHIVED]: { label: 'Archived', cls: 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]' },
  [CONTENT_STATUS.DRAFT]: { label: 'Draft', cls: 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]' },
};

interface BrandRegistryRowProps {
  brand: DeviceBrandDto;
  isSuperAdmin: boolean;
  busy: boolean;
  expanded: boolean;
  selected?: boolean;
  onToggleExpand: () => void;
  onGuardAction: (proceed: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
  onToggleSelect?: () => void;
  onToggleDesk: (b: DeviceBrandDto) => void;
  onChangePublic: (b: DeviceBrandDto, status: ContentStatus) => void;
  onSaveFamilies: (b: DeviceBrandDto, modelFamilies: DeviceBrandModelFamilyDto[]) => Promise<boolean>;
}

export function BrandRegistryRow({ brand, isSuperAdmin, busy, expanded, selected, onToggleExpand, onGuardAction, onDirtyChange, onToggleSelect, onToggleDesk, onChangePublic, onSaveFamilies }: BrandRegistryRowProps) {
  const formatFamilies = (dt: DeviceType) => (brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', ');
  const [editingModels, setEditingModels] = useState(false);
  const [deviceType, setDeviceType] = useState<DeviceType>(brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP);
  const [familiesText, setFamiliesText] = useState('');

  const handleOpenModels = () => {
    const dt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP;
    setDeviceType(dt);
    setFamiliesText(formatFamilies(dt));
    onDirtyChange(false);
    setEditingModels(true);
  };

  const handleDeviceTypeChange = (nextDt: DeviceType) => onGuardAction(() => {
    setDeviceType(nextDt);
    setFamiliesText(formatFamilies(nextDt));
    onDirtyChange(false);
  });

  const handleCloseModels = () => onGuardAction(() => { onDirtyChange(false); setEditingModels(false); });

  const handleSave = async () => {
    const kept = (brand.modelFamilies || []).filter((mf) => mf.deviceType !== deviceType);
    const added = familiesText.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name, deviceType }));
    if (await onSaveFamilies(brand, [...kept, ...added])) { onDirtyChange(false); setEditingModels(false); }
  };

  const meta = STATUS_META[brand.publicStatus] || STATUS_META[CONTENT_STATUS.DRAFT];

  return (
    <div className="px-3 py-2.5 text-sm">
      <div className="flex items-center gap-2.5">
        {isSuperAdmin && onToggleSelect && (
          <input type="checkbox" aria-label={`Select ${brand.name}`} checked={Boolean(selected)} onChange={onToggleSelect} className="w-4 h-4 accent-[var(--brand-primary)] shrink-0 cursor-pointer" />
        )}
        <button
          type="button"
          onClick={() => { if (expanded) { onDirtyChange(false); setEditingModels(false); } onToggleExpand(); }}
          aria-expanded={expanded}
          className="sd-compact flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer rounded-md focus-visible:outline-none"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--brand-text)] truncate">{brand.name}</span>
              <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${meta.cls}`}>{meta.label}</span>
            </div>
            <p className="text-xs text-[var(--brand-muted)] truncate">{brand.deviceTypes.map((dt) => dt.replace(/_/g, ' ')).join(', ')}</p>
          </div>
          <svg className={`w-4 h-4 text-[var(--brand-muted)] shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="mt-2 pt-2 border-t border-[var(--brand-border-subtle)] space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={`Website status for ${brand.name}`}
              disabled={!isSuperAdmin || busy}
              value={brand.publicStatus}
              onChange={(e) => onChangePublic(brand, e.target.value as ContentStatus)}
              className="sd-compact sd-select min-h-[36px] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg pl-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]"
            >
              <option value={CONTENT_STATUS.DRAFT}>Website: Draft</option>
              <option value={CONTENT_STATUS.PUBLISHED}>Website: Live</option>
              <option value={CONTENT_STATUS.ARCHIVED}>Website: Archived</option>
            </select>
            <select
              aria-label={`Desk visibility for ${brand.name}`}
              disabled={!isSuperAdmin || busy}
              value={brand.deskEnabled ? 'shown' : 'hidden'}
              onChange={(e) => { if ((e.target.value === 'shown') !== brand.deskEnabled) onToggleDesk(brand); }}
              className="sd-compact sd-select min-h-[36px] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg pl-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]"
            >
              <option value="shown">Desk: Shown</option>
              <option value="hidden">Desk: Hidden</option>
            </select>
            {isSuperAdmin && !editingModels && <Button size="sm" variant="outline" onClick={handleOpenModels}>Edit Models</Button>}
            <Button size="sm" variant="ghost" onClick={onToggleExpand} className="ml-auto">Close</Button>
          </div>

          {!editingModels && brand.modelFamilies && brand.modelFamilies.length > 0 && (
            <p className="text-[var(--brand-muted)] truncate"><strong className="font-semibold text-[var(--brand-text)]">Models:</strong> {brand.modelFamilies.map((mf) => mf.name).join(', ')}</p>
          )}

          {editingModels && isSuperAdmin && (
            <div className="pt-1 space-y-2">
              <div className="flex flex-wrap items-end gap-2">
                <select
                  aria-label={`Device type for ${brand.name} models`}
                  value={deviceType}
                  onChange={(e) => handleDeviceTypeChange(e.target.value as DeviceType)}
                  className="sd-compact sd-select min-h-[36px] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg pl-2.5 py-1 text-xs font-semibold"
                >
                  {brand.deviceTypes.map((dt) => <option key={dt} value={dt}>{dt.replace(/_/g, ' ')}</option>)}
                </select>
                <div className="w-full sm:flex-1 sm:min-w-[180px]">
                  <FormInput
                    label="Model Families (comma-separated)"
                    value={familiesText}
                    onChange={(e) => { const v = e.target.value; setFamiliesText(v); onDirtyChange(v.trim() !== formatFamilies(deviceType).trim()); }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="primary" loading={busy} onClick={handleSave}>Save Models</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={handleCloseModels}>Close</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}