'use client';

import { FormInput, FormTextarea } from '@/components/ui/FormField';

export function BrandRepairProfileFields({
  modelGuidance,
  issuesText,
  onChangeGuidance,
  onChangeIssues,
}: {
  modelGuidance: string;
  issuesText: string;
  onChangeGuidance: (val: string) => void;
  onChangeIssues: (val: string) => void;
}) {
  return (
    <details className="border-t border-[var(--brand-border-subtle)] pt-2">
      <summary className="cursor-pointer text-xs font-semibold text-[var(--brand-primary)] select-none">
        Repair Profile &amp; Guidance (DB SSOT)
      </summary>
      <div className="grid grid-cols-1 gap-2 pt-2">
        <FormInput
          label="Model & Upgrade Guidance"
          placeholder="e.g. Inspiron & Latitude allow DDR/SSD upgrades; XPS often solders RAM."
          value={modelGuidance}
          onChange={(e) => onChangeGuidance(e.target.value)}
        />
        <FormTextarea
          label="Common Issues (1 per line, max 8)"
          rows={3}
          value={issuesText}
          onChange={(e) => onChangeIssues(e.target.value)}
        />
      </div>
    </details>
  );
}
