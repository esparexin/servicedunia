'use client';

import type { MasterAttributeDto } from '@servicedunia/contracts';
import { FormInput, FormSelect } from '@/components/ui/FormField';

export interface RuleAndConstraintsDraft {
  dependsOnSlug: string;
  operator: 'eq' | 'neq' | 'in';
  ruleValue: string;
  minValue?: string;
  maxValue?: string;
  stepValue?: string;
  validationRegex?: string;
}

interface QuoteAttributeRuleFieldsProps {
  draft: RuleAndConstraintsDraft;
  attributes: MasterAttributeDto[];
  excludeSlug?: string;
  valueType?: MasterAttributeDto['valueType'];
  showConstraints?: boolean;
  onChange: (patch: Partial<RuleAndConstraintsDraft>) => void;
}

/** Shared editor for conditional visibility rules and numeric/regex attribute constraints. */
export function QuoteAttributeRuleFields({
  draft,
  attributes,
  excludeSlug,
  valueType = 'text',
  showConstraints = false,
  onChange,
}: QuoteAttributeRuleFieldsProps) {
  const candidates = attributes.filter((a) => a.slug !== excludeSlug);
  return (
    <div className="space-y-2 border-t border-[var(--brand-border-subtle)] pt-2">
      {showConstraints && valueType === 'number' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <FormInput label="Min Value" type="number" step="any" value={draft.minValue || ''} onChange={(e) => onChange({ minValue: e.target.value })} />
          <FormInput label="Max Value" type="number" step="any" value={draft.maxValue || ''} onChange={(e) => onChange({ maxValue: e.target.value })} />
          <FormInput label="Step Value" type="number" step="any" min="0.0001" value={draft.stepValue || ''} onChange={(e) => onChange({ stepValue: e.target.value })} />
        </div>
      )}
      {showConstraints && valueType === 'text' && (
        <FormInput
          label="Validation Regex (Optional)"
          value={draft.validationRegex || ''}
          onChange={(e) => onChange({ validationRegex: e.target.value })}
          placeholder="e.g. ^[0-9]+(\\.[0-9]+)?mm$"
        />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <FormSelect label="Depends On Attribute" value={draft.dependsOnSlug} onChange={(e) => onChange({ dependsOnSlug: e.target.value })}>
          <option value="">Always visible</option>
          {candidates.map((a) => (
            <option key={a.id} value={a.slug}>{a.name} ({a.slug})</option>
          ))}
        </FormSelect>
        <FormSelect
          label="Condition Operator"
          value={draft.operator}
          disabled={!draft.dependsOnSlug}
          onChange={(e) => onChange({ operator: e.target.value as 'eq' | 'neq' | 'in' })}
        >
          <option value="eq">Equals (eq)</option>
          <option value="neq">Not equal (neq)</option>
          <option value="in">In list (in)</option>
        </FormSelect>
        <FormInput
          label="Condition Value(s)"
          disabled={!draft.dependsOnSlug}
          value={draft.ruleValue}
          onChange={(e) => onChange({ ruleValue: e.target.value })}
          placeholder={draft.operator === 'in' ? 'Comma-separated slugs' : 'Option or value'}
        />
      </div>
    </div>
  );
}
