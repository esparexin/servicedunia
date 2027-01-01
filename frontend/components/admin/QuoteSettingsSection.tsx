'use client';

import type { UpdateSiteSettingsInput } from '@servicedunia/contracts';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { FormInput, FormTextarea } from '@/components/ui/FormField';

export function QuoteSettingsSection({
  form,
  onFieldChange,
  onToggleAutoIssue,
}: {
  form: UpdateSiteSettingsInput;
  onFieldChange: (key: keyof UpdateSiteSettingsInput, val: string) => void;
  onToggleAutoIssue: (next: boolean) => void;
}) {
  return (
    <CollapsibleSection title="Quotation Defaults" hint="GSTIN, response timeframe & auto-issue">
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <FormInput
            label="Expected Response Timeframe"
            value={form.quoteResponseTimeframe || ''}
            onChange={(e) => onFieldChange('quoteResponseTimeframe', e.target.value)}
            placeholder="e.g. Within 24 hours"
          />
          <FormInput
            label="Quotation GSTIN (Optional)"
            value={form.quoteGstin || ''}
            onChange={(e) => onFieldChange('quoteGstin', e.target.value)}
            placeholder="Optional GSTIN shown on quotation PDFs"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--brand-text)] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.quoteAutoIssue)}
            onChange={(e) => onToggleAutoIssue(e.target.checked)}
            className="w-4 h-4 rounded border-[var(--brand-border-strong)]"
          />
          <span>Auto-issue quotations immediately when all items have configured prices</span>
        </label>
        <FormTextarea
          label="Quotation Terms & Conditions"
          rows={2}
          value={form.quoteTerms || ''}
          onChange={(e) => onFieldChange('quoteTerms', e.target.value)}
          placeholder="Warranty, validity period, installation exclusions..."
        />
      </div>
    </CollapsibleSection>
  );
}
