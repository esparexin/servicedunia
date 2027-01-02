'use client';

import { useState } from 'react';
import { CONTENT_STATUS, DEVICE_TYPES, type ContentStatus, type DeviceBrandDto, type DeviceType, type UpdateDeviceBrandInput } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { BrandRepairProfileFields } from './BrandRepairProfileFields';
import { buildBrandDetailsPatch } from './deviceModelFormHelpers';

const STATUS_META: Record<ContentStatus, { label: string; cls: string }> = {
  [CONTENT_STATUS.PUBLISHED]: { label: 'Live', cls: 'bg-[var(--brand-success-bg)] text-[var(--brand-success)]' },
  [CONTENT_STATUS.ARCHIVED]: { label: 'Archived', cls: 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]' },
  [CONTENT_STATUS.DRAFT]: { label: 'Draft', cls: 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]' },
};

interface BrandRegistryRowProps {
  brand: DeviceBrandDto;
  canWrite?: boolean;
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
  onSaveDetails: (b: DeviceBrandDto, patch: UpdateDeviceBrandInput) => Promise<boolean>;
}

export function BrandRegistryRow({ brand, canWrite, isSuperAdmin, busy, expanded, selected, onToggleExpand, onGuardAction, onDirtyChange, onToggleSelect, onToggleDesk, onChangePublic, onSaveDetails }: BrandRegistryRowProps) {
  const allowWrite = canWrite ?? isSuperAdmin;
  const initialDt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP;
  const formatFamilies = (dt: DeviceType) => (brand.modelFamilies || []).filter((f) => f.deviceType === dt).map((f) => f.name).join(', ');
  const [deviceType, setDeviceType] = useState<DeviceType>(initialDt);
  const [familiesText, setFamiliesText] = useState(() => formatFamilies(initialDt));
  const [modelGuidance, setModelGuidance] = useState(() => brand.repairProfile?.modelGuidance || '');
  const [issuesText, setIssuesText] = useState(() => (brand.repairProfile?.commonIssues || []).join('\n'));

  const syncFromBrand = (nextDt = brand.deviceTypes[0] || DEVICE_TYPES.LAPTOP) => {
    setDeviceType(nextDt);
    setFamiliesText(formatFamilies(nextDt));
    setModelGuidance(brand.repairProfile?.modelGuidance || '');
    setIssuesText((brand.repairProfile?.commonIssues || []).join('\n'));
    onDirtyChange(false);
  };

  const handleHeaderToggle = () => { if (!expanded) syncFromBrand(); onToggleExpand(); };
  const handleDeviceTypeChange = (nextDt: DeviceType) => onGuardAction(() => syncFromBrand(nextDt));

  const hadProfile = Boolean(brand.repairProfile?.modelGuidance?.trim() || brand.repairProfile?.commonIssues?.length);
  const handleSave = async () => {
    const patch = buildBrandDetailsPatch(brand.modelFamilies, deviceType, familiesText, modelGuidance, issuesText, hadProfile);
    if (await onSaveDetails(brand, patch)) onDirtyChange(false);
  };

  const meta = STATUS_META[brand.publicStatus] || STATUS_META[CONTENT_STATUS.DRAFT];

  return (
    <div className="px-3 py-2 text-sm">
      <div className="flex items-center gap-2.5">
        {isSuperAdmin && onToggleSelect && (
          <input type="checkbox" aria-label={`Select ${brand.name}`} checked={Boolean(selected)} onChange={onToggleSelect} className="cursor-pointer" />
        )}
        <button
          type="button"
          onClick={handleHeaderToggle}
          aria-expanded={expanded}
          className="sd-compact flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer rounded-md focus-visible:outline-none"
        >
          <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-3">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-semibold text-[var(--brand-text)]">{brand.name}</span>
              <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${meta.cls}`}>{meta.label}</span>
            </div>
            <p className="text-xs text-[var(--brand-muted)] leading-snug sm:truncate min-w-0">{brand.deviceTypes.map((dt) => dt.replace(/_/g, ' ')).join(', ')}</p>
          </div>
          <svg className={`w-4 h-4 text-[var(--brand-muted)] shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-[var(--brand-border-subtle)] space-y-2.5 text-xs">
          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2">
            <select
              aria-label={`Website status for ${brand.name}`}
              disabled={!isSuperAdmin || busy}
              value={brand.publicStatus}
              onChange={(e) => onChangePublic(brand, e.target.value as ContentStatus)}
              className="sd-compact sd-select w-full sm:w-auto h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-text)]"
            >
              <option value={CONTENT_STATUS.DRAFT}>Website: Draft</option>
              <option value={CONTENT_STATUS.PUBLISHED}>Website: Live</option>
              <option value={CONTENT_STATUS.ARCHIVED}>Website: Archived</option>
            </select>
            <select
              aria-label={`Desk visibility for ${brand.name}`}
              disabled={!allowWrite || busy}
              value={brand.deskEnabled ? 'shown' : 'hidden'}
              onChange={(e) => { if ((e.target.value === 'shown') !== brand.deskEnabled) onToggleDesk(brand); }}
              className="sd-compact sd-select w-full sm:w-auto h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-text)]"
            >
              <option value="shown">Desk: Shown</option>
              <option value="hidden">Desk: Hidden</option>
            </select>
          </div>

          {allowWrite && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-2 items-end">
                <select
                  aria-label={`Device type for ${brand.name} models`}
                  value={deviceType}
                  onChange={(e) => handleDeviceTypeChange(e.target.value as DeviceType)}
                  className="sd-compact sd-select h-10 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-text)]"
                >
                  {brand.deviceTypes.map((dt) => <option key={dt} value={dt}>{dt.replace(/_/g, ' ')}</option>)}
                </select>
                <FormInput
                  label="Model Families (comma-separated)"
                  value={familiesText}
                  onChange={(e) => { const v = e.target.value; setFamiliesText(v); onDirtyChange(v.trim() !== formatFamilies(deviceType).trim()); }}
                />
              </div>
              <BrandRepairProfileFields
                modelGuidance={modelGuidance}
                issuesText={issuesText}
                onChangeGuidance={(v) => { setModelGuidance(v); onDirtyChange(true); }}
                onChangeIssues={(v) => { setIssuesText(v); onDirtyChange(true); }}
              />
              <div className="flex items-center gap-2">
                <Button size="sm" variant="primary" loading={busy} onClick={handleSave}>Save Models</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={onToggleExpand}>Close</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}