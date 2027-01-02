'use client';

import {
  QUOTE_RULE_OPERATORS,
  type MasterAttributeDto,
  type QuoteRuleCondition,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';

interface QuoteRuleConditionsEditorProps {
  title: string;
  conditions: QuoteRuleCondition[];
  attributes: MasterAttributeDto[];
  onChange: (next: QuoteRuleCondition[]) => void;
}

/** Declarative attribute-condition builder (eq, neq, in, not_in, gte, lte, exists) with zero arbitrary code. */
export function QuoteRuleConditionsEditor({
  title,
  conditions,
  attributes,
  onChange,
}: QuoteRuleConditionsEditorProps) {
  const addRow = () => {
    const firstSlug = attributes[0]?.slug || '';
    if (!firstSlug) return;
    onChange([...conditions, { attributeSlug: firstSlug, operator: 'eq', value: '' }]);
  };

  return (
    <fieldset className="rounded-lg border border-[var(--brand-border)] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <legend className="px-1 text-xs font-semibold text-[var(--brand-text)]">{title}</legend>
        <Button type="button" size="sm" variant="ghost" onClick={addRow}>+ Condition</Button>
      </div>
      {conditions.length === 0 ? (
        <p className="text-[11px] text-[var(--brand-muted)]">No attribute filters added.</p>
      ) : (
        <div className="space-y-2">
          {conditions.map((cond, idx) => (
            <div key={`${idx}-${cond.attributeSlug}`} className="grid grid-cols-1 sm:grid-cols-[1.2fr_0.9fr_1.2fr_auto] gap-2 items-end">
              <FormSelect
                label="Attribute"
                value={cond.attributeSlug}
                onChange={(e) => onChange(conditions.map((c, i) => (i === idx ? { ...c, attributeSlug: e.target.value } : c)))}
              >
                {attributes.map((a) => <option key={a.id} value={a.slug}>{a.name} ({a.slug})</option>)}
              </FormSelect>
              <FormSelect
                label="Operator"
                value={cond.operator}
                onChange={(e) => onChange(conditions.map((c, i) => (i === idx ? { ...c, operator: e.target.value as QuoteRuleCondition['operator'] } : c)))}
              >
                {QUOTE_RULE_OPERATORS.map((op) => <option key={op} value={op}>{op}</option>)}
              </FormSelect>
              <FormInput
                label="Value (comma-separated for in/not_in)"
                disabled={cond.operator === 'exists'}
                value={Array.isArray(cond.value) ? cond.value.join(', ') : String(cond.value ?? '')}
                onChange={(e) => {
                  const raw = e.target.value;
                  const val = cond.operator === 'in' || cond.operator === 'not_in'
                    ? raw.split(',').map((s) => s.trim()).filter(Boolean)
                    : raw;
                  onChange(conditions.map((c, i) => (i === idx ? { ...c, value: val } : c)));
                }}
              />
              <Button type="button" size="sm" variant="danger" onClick={() => onChange(conditions.filter((_, i) => i !== idx))}>Remove</Button>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
