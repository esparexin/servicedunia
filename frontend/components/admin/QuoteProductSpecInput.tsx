'use client';

import type { ResolvedProductFieldDto } from '@servicedunia/contracts';
import { FormInput, FormSelect } from '@/components/ui/FormField';

interface Props {
  field: ResolvedProductFieldDto;
  val: unknown;
  onSetSpec: (slug: string, val: unknown) => void;
}

export function QuoteProductSpecInput({ field, val, onSetSpec }: Props) {
  const label = field.unitSymbol ? `${field.name} (${field.unitSymbol})` : field.name;

  if (field.valueType === 'boolean') {
    return (
      <label className="inline-flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(val)}
          onChange={(e) => onSetSpec(field.slug, e.target.checked)}
          className="w-4 h-4 rounded border-[var(--brand-border-strong)]"
        />
        <span>{label}</span>
      </label>
    );
  }

  if (field.valueType === 'multi_select' && field.options.length > 0) {
    const selected = Array.isArray(val) ? val.map(String) : val ? [String(val)] : [];
    const legacy = selected.filter((v) => !field.options.some((o) => o.value === v));
    const allOpts = [...field.options, ...legacy.map((v) => ({ value: v, label: `${v} (legacy value)` }))];
    return (
      <fieldset className="sm:col-span-2 space-y-1.5 rounded-lg border border-[var(--brand-border)] p-2.5">
        <legend className="px-1 text-xs font-semibold text-[var(--brand-text)]">
          {label}{field.isRequired ? ' *' : ''}
        </legend>
        <div className="flex flex-wrap gap-2">
          {allOpts.map((opt) => (
            <label
              key={opt.value}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--brand-border)] px-2.5 py-1 text-xs cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.includes(opt.value)}
                onChange={(e) => {
                  const next = e.target.checked ? [...selected, opt.value] : selected.filter((v) => v !== opt.value);
                  onSetSpec(field.slug, Array.from(new Set(next)));
                }}
                className="h-4 w-4 rounded border-[var(--brand-border-strong)]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  if ((field.valueType === 'select' || field.valueType === 'text') && field.options.length > 0) {
    const current = val === undefined || val === null ? '' : String(val);
    const hasCustom = Boolean(current) && !field.options.some((opt) => opt.value === current);
    return (
      <FormSelect label={label} required={field.isRequired} value={current} onChange={(e) => onSetSpec(field.slug, e.target.value)}>
        <option value="">Select...</option>
        {hasCustom && <option value={current}>{current} (legacy value)</option>}
        {field.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </FormSelect>
    );
  }

  return (
    <FormInput
      label={label}
      required={field.isRequired}
      type={field.valueType === 'number' ? 'number' : 'text'}
      placeholder={field.slug === 'warranty' ? 'e.g. 6 months, 12 months, 1 year, 2 years' : undefined}
      value={val === undefined || val === null ? '' : String(val)}
      onChange={(e) =>
        onSetSpec(field.slug, field.valueType === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)
      }
    />
  );
}
