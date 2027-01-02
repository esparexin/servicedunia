'use client';

import type {
  MasterAttributeDto,
  MasterConditionalRule,
  MasterUnitDto,
} from '@servicedunia/contracts';
import {
  buildConditionalRulePayload,
  formatConditionalRuleValue,
} from '@/lib/quote-master-options';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { QuoteAttributeRuleFields } from './QuoteAttributeRuleFields';

export interface TemplateFieldOverridePatch {
  defaultValueText?: string;
  unitIdOverride?: string | null;
  optionsOverrideText?: string;
  conditionalRuleOverride?: MasterConditionalRule | null;
}

interface AdminQuoteTemplateFieldOverridesProps {
  attr?: MasterAttributeDto;
  attributes: MasterAttributeDto[];
  units: MasterUnitDto[];
  defaultValueText: string;
  unitIdOverride: string | null;
  optionsOverrideText: string;
  conditionalRuleOverride: MasterConditionalRule | null;
  onChange: (patch: TemplateFieldOverridePatch) => void;
}

/** Preserves and exposes template-field defaults, unit/options overrides, and conditional rules. */
export function AdminQuoteTemplateFieldOverrides({
  attr,
  attributes,
  units,
  defaultValueText,
  unitIdOverride,
  optionsOverrideText,
  conditionalRuleOverride,
  onChange,
}: AdminQuoteTemplateFieldOverridesProps) {
  const hasOverride = Boolean(
    defaultValueText.trim() || unitIdOverride || optionsOverrideText.trim() || conditionalRuleOverride,
  );
  const curRule = {
    dependsOnSlug: conditionalRuleOverride?.dependsOnAttributeSlug || '',
    operator: conditionalRuleOverride?.operator || ('eq' as const),
    ruleValue: formatConditionalRuleValue(conditionalRuleOverride),
  };

  return (
    <details className="border-t border-[var(--brand-border-subtle)] pt-2">
      <summary className="cursor-pointer text-[11px] font-semibold text-[var(--brand-primary)] select-none">
        Field Defaults &amp; Overrides {hasOverride ? '(Configured)' : '(Optional)'}
      </summary>
      <div className="mt-2.5 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <FormInput
            label="Default Value"
            value={defaultValueText}
            onChange={(e) => onChange({ defaultValueText: e.target.value })}
            placeholder={attr?.valueType === 'multi_select' ? 'Comma-separated option values' : 'Optional default'}
          />
          <FormSelect
            label="Unit Override"
            value={unitIdOverride || ''}
            onChange={(e) => onChange({ unitIdOverride: e.target.value || null })}
          >
            <option value="">Inherit attribute unit</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
            ))}
          </FormSelect>
        </div>
        {(attr?.valueType === 'select' || attr?.valueType === 'multi_select' || attr?.valueType === 'text') && (
          <FormInput
            label="Options Override (comma-separated, value | label)"
            value={optionsOverrideText}
            onChange={(e) => onChange({ optionsOverrideText: e.target.value })}
            placeholder="Leave blank to inherit attribute options"
          />
        )}
        <QuoteAttributeRuleFields
          draft={curRule}
          attributes={attributes}
          excludeSlug={attr?.slug}
          onChange={(patch) => {
            const next = { ...curRule, ...patch };
            onChange({
              conditionalRuleOverride: buildConditionalRulePayload({
                dependsOnAttributeSlug: next.dependsOnSlug,
                operator: next.operator,
                valueText: next.ruleValue,
              }),
            });
          }}
        />
      </div>
    </details>
  );
}
