'use client';

import {
  KNOWLEDGE_TOPIC_LABELS,
  OS_PLATFORMS,
  OS_PLATFORM_LABELS,
  SAFETY_SCOPE_LABELS,
  type KnowledgeTopic,
  type OsPlatform,
  type SafetyScope,
} from '@servicedunia/contracts';
import type { BlogFormValues } from './blogFormHelpers';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';

const OS_LIST = Object.values(OS_PLATFORMS);

export function BlogMetadataFields({
  form,
  onChange,
}: {
  form: BlogFormValues;
  onChange: (updater: (prev: BlogFormValues) => BlogFormValues) => void;
}) {
  const toggleOs = (os: OsPlatform) =>
    onChange((f) => ({
      ...f,
      osPlatforms: f.osPlatforms.includes(os) ? f.osPlatforms.filter((o) => o !== os) : [...f.osPlatforms, os],
    }));

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
      <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">Knowledge Metadata &amp; Safety</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormSelect label="Topic" value={form.topic || ''} onChange={(e) => onChange((f) => ({ ...f, topic: (e.target.value || undefined) as KnowledgeTopic | undefined }))}>
          <option value="">General / Unspecified</option>
          {Object.entries(KNOWLEDGE_TOPIC_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </FormSelect>
        <FormSelect label="Safety Scope" value={form.safetyScope || ''} onChange={(e) => onChange((f) => ({ ...f, safetyScope: (e.target.value || undefined) as SafetyScope | undefined }))}>
          <option value="">Unspecified</option>
          {Object.entries(SAFETY_SCOPE_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </FormSelect>
      </div>
      <div className="space-y-1">
        <span className="block text-xs font-semibold text-slate-700">Operating Systems</span>
        <div className="flex flex-wrap gap-3 text-xs text-slate-700">
          {OS_LIST.map((os) => (
            <label key={os} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={form.osPlatforms.includes(os)} onChange={() => toggleOs(os)} />
              <span>{OS_PLATFORM_LABELS[os]}</span>
            </label>
          ))}
        </div>
      </div>
      <FormTextarea
        label="Data Preservation Warning (for Data Recovery / OS guides)"
        rows={2}
        maxLength={500}
        placeholder="Important notice to stop writes or avoid formatting before diagnosis..."
        value={form.dataPreservationNotice}
        onChange={(e) => onChange((f) => ({ ...f, dataPreservationNotice: e.target.value }))}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormInput
          label="Related Brand Slugs (CSV)"
          placeholder="apple, dell, lenovo"
          value={form.relatedBrandSlugsText}
          onChange={(e) => onChange((f) => ({ ...f, relatedBrandSlugsText: e.target.value }))}
        />
        <FormInput
          label="Related Service Slugs (CSV)"
          placeholder="laptop-ram-ssd-storage-upgrade-macherla"
          value={form.relatedServiceSlugsText}
          onChange={(e) => onChange((f) => ({ ...f, relatedServiceSlugsText: e.target.value }))}
        />
      </div>
      <FormInput
        label="Last Verified Date"
        type="date"
        value={form.lastVerifiedAt}
        onChange={(e) => onChange((f) => ({ ...f, lastVerifiedAt: e.target.value }))}
      />
      <FormTextarea
        label="Verification Sources (Label | https://url per line)"
        rows={2}
        placeholder="Apple Support | https://support.apple.com"
        value={form.verificationSourcesText}
        onChange={(e) => onChange((f) => ({ ...f, verificationSourcesText: e.target.value }))}
      />
    </div>
  );
}
