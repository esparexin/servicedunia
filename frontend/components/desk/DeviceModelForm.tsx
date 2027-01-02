'use client';

import type { FormEvent } from 'react';
import {
  ARCHITECTURE_LABELS,
  CONTENT_STATUS,
  DEVICE_TYPES,
  HARDWARE_ARCHITECTURES,
  SYMPTOM_LABELS,
  UPGRADE_COMPATIBILITY,
  UPGRADE_COMPATIBILITY_LABELS,
  type ContentStatus,
  type DeviceBrandDto,
  type DeviceType,
  type HardwareArchitecture,
  type ServiceDto,
  type UpgradeCompatibility,
} from '@servicedunia/contracts';
import { AssociationPickerField } from '@/components/ui/AssociationPickerField';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { VerificationSourcesField } from '@/components/ui/VerificationSourcesField';
import { parseCsvTokens, type ModelFormValues } from './deviceModelFormHelpers';

const DEVICE_TYPE_OPTIONS = Object.values(DEVICE_TYPES);
const SYMPTOM_OPTIONS = Object.entries(SYMPTOM_LABELS).map(([value, label]) => ({ value, label, hint: value }));

export function DeviceModelForm({
  brands,
  services,
  editId,
  isSuperAdmin,
  form,
  fieldErrors,
  saving,
  onChange,
  onSubmit,
  onCancel,
}: {
  brands: DeviceBrandDto[];
  services: ServiceDto[];
  editId: string | null;
  isSuperAdmin: boolean;
  form: ModelFormValues;
  fieldErrors: Record<string, string>;
  saving: boolean;
  onChange: (updater: (prev: ModelFormValues) => ModelFormValues) => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}) {
  const selectedBrand = brands.find((b) => b._id === form.brand);
  const familyOptions = selectedBrand?.modelFamilies || [];
  const serviceOptions = services.map((s) => ({ value: s.slug, label: s.title, hint: s.slug }));

  return (
    <form onSubmit={onSubmit} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormSelect label="Brand" required value={form.brand} error={fieldErrors.brand} onChange={(e) => onChange((f) => ({ ...f, brand: e.target.value, modelFamily: '' }))}>
          <option value="">Select brand...</option>
          {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </FormSelect>
        {familyOptions.length > 0 ? (
          <FormSelect label="Model Family" required value={form.modelFamily} error={fieldErrors.modelFamily} onChange={(e) => onChange((f) => ({ ...f, modelFamily: e.target.value }))}>
            <option value="">Select family...</option>
            {familyOptions.map((mf) => <option key={`${mf.deviceType}-${mf.name}`} value={mf.name}>{mf.name}</option>)}
          </FormSelect>
        ) : (
          <FormInput label="Model Family" required value={form.modelFamily} error={fieldErrors.modelFamily} onChange={(e) => onChange((f) => ({ ...f, modelFamily: e.target.value }))} />
        )}
        <FormInput label="Model Name" required placeholder="MacBook Air (M1, 2020)" value={form.modelName} error={fieldErrors.modelName} onChange={(e) => onChange((f) => ({ ...f, modelName: e.target.value }))} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <FormSelect label="Device Type" value={form.deviceType} onChange={(e) => onChange((f) => ({ ...f, deviceType: e.target.value as DeviceType }))}>
          {DEVICE_TYPE_OPTIONS.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
        </FormSelect>
        <FormSelect label="Architecture" value={form.architecture} onChange={(e) => onChange((f) => ({ ...f, architecture: e.target.value as HardwareArchitecture }))}>
          {Object.values(HARDWARE_ARCHITECTURES).map((a) => <option key={a} value={a}>{ARCHITECTURE_LABELS[a]}</option>)}
        </FormSelect>
        <FormInput label="Generation" placeholder="M1 / 12th Gen Intel" value={form.generation} onChange={(e) => onChange((f) => ({ ...f, generation: e.target.value }))} />
        <FormInput label="Release Year" type="number" min={1995} max={2035} placeholder="2020" value={form.releaseYear} onChange={(e) => onChange((f) => ({ ...f, releaseYear: e.target.value }))} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormInput label="Identifiers (CSV)" placeholder="A2337, MacBookAir10,1" value={form.identifiersText} onChange={(e) => onChange((f) => ({ ...f, identifiersText: e.target.value }))} />
        <FormSelect label="RAM Compatibility" value={form.ramCompatibility} onChange={(e) => onChange((f) => ({ ...f, ramCompatibility: e.target.value as UpgradeCompatibility }))}>
          {Object.values(UPGRADE_COMPATIBILITY).map((v) => <option key={v} value={v}>{UPGRADE_COMPATIBILITY_LABELS[v]}</option>)}
        </FormSelect>
        <FormSelect label="Storage Compatibility" value={form.storageCompatibility} onChange={(e) => onChange((f) => ({ ...f, storageCompatibility: e.target.value as UpgradeCompatibility }))}>
          {Object.values(UPGRADE_COMPATIBILITY).map((v) => <option key={v} value={v}>{UPGRADE_COMPATIBILITY_LABELS[v]}</option>)}
        </FormSelect>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormInput label="Hardware Summary" placeholder="Concise verified summary..." value={form.hardwareSummary} onChange={(e) => onChange((f) => ({ ...f, hardwareSummary: e.target.value }))} />
        <FormInput label="Compatibility Note" placeholder="Memory / SSD bay verification..." value={form.compatibilityNote} onChange={(e) => onChange((f) => ({ ...f, compatibilityNote: e.target.value }))} />
        <FormInput label="Last Verified Date" type="date" value={form.lastVerifiedAt} onChange={(e) => onChange((f) => ({ ...f, lastVerifiedAt: e.target.value }))} />
      </div>
      {editId && isSuperAdmin && (
        <FormSelect label="Publication Status" value={form.status} onChange={(e) => onChange((f) => ({ ...f, status: e.target.value as ContentStatus }))}>
          <option value={CONTENT_STATUS.DRAFT}>DRAFT</option>
          <option value={CONTENT_STATUS.PUBLISHED}>PUBLISHED</option>
          <option value={CONTENT_STATUS.ARCHIVED}>ARCHIVED</option>
        </FormSelect>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <AssociationPickerField
          label="Common Symptoms (SSOT)"
          placeholder="Search symptoms..."
          options={SYMPTOM_OPTIONS}
          selected={parseCsvTokens(form.symptomKeysText, 12)}
          onChange={(next) => onChange((f) => ({ ...f, symptomKeysText: next.join(', ') }))}
        />
        <AssociationPickerField
          label="Related Repair Services"
          placeholder="Search services..."
          options={serviceOptions}
          selected={parseCsvTokens(form.serviceSlugsText, 10)}
          onChange={(next) => onChange((f) => ({ ...f, serviceSlugsText: next.slice(0, 10).join(', ') }))}
        />
      </div>
      <VerificationSourcesField
        label="Official Sources (Label | https://url per line)"
        placeholder="Apple Support — Technical Specifications | https://support.apple.com"
        value={form.verificationSourcesText}
        onChange={(v) => onChange((f) => ({ ...f, verificationSourcesText: v }))}
      />
      <div className="flex gap-2 pt-1">
        <Button type="submit" size="sm" loading={saving}>{editId ? 'Save Model' : 'Create Draft Model'}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
