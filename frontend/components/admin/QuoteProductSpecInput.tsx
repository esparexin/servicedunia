'use client';

import { useState } from 'react';
import { validateSpecValueType, type ResolvedProductFieldDto } from '@servicedunia/contracts';
import { FormInput, FormSelect } from '@/components/ui/FormField';

interface Props {
  field: ResolvedProductFieldDto;
  val: unknown;
  onSetSpec: (slug: string, val: unknown) => void;
}

export function QuoteProductSpecInput({ field, val, onSetSpec }: Props) {
  const [touched, setTouched] = useState(false);
  const label = field.unitSymbol ? `${field.name} (${field.unitSymbol})` : field.name;
  const normalizedForCheck = field.valueType === 'number' && typeof val === 'string' && val.trim() ? Number(val) : val;
  const inlineError = touched ? (validateSpecValueType(field, normalizedForCheck) ?? undefined) : undefined;

  if (field.valueType === 'boolean') {
    return (
      <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold pt-2 cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(val)}
          onChange={(e) => { setTouched(true); onSetSpec(field.slug, e.target.checked); }}
          className="w-4 h-4 rounded border-[var(--brand-border-strong)]"
        />
        <span>{label}</span>
      </label>
    );
  }

  if (field.valueType === 'multi_select' && field.options.length > 0) {
    const selected = Array.isArray(val) ? val.map(String) : val ? [String(val)] : [];
    const legacy = selected.filter((v) => !field.options.some((o) => o.value === v));
    const allOpts = [...field.options, ...legacy.map((v) => ({ value: v, label: `${v} (legacy)` }))];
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
      <FormSelect
        label={label}
        required={field.isRequired}
        error={inlineError}
        value={current}
        onBlur={() => setTouched(true)}
        onChange={(e) => { setTouched(true); onSetSpec(field.slug, e.target.value); }}
      >
        <option value="">Select...</option>
        {hasCustom && <option value={current}>{current} (legacy value)</option>}
        {field.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </FormSelect>
    );
  }

  const hint = field.slug === 'warranty' ? 'Format: 6 months, 1 year, 2 years' : undefined;
  return (
    <FormInput
      label={label}
      required={field.isRequired}
      hint={hint}
      error={inlineError}
      type={field.valueType === 'number' ? 'number' : 'text'}
      min={field.valueType === 'number' ? (field.minValue ?? undefined) : undefined}
      max={field.valueType === 'number' ? (field.maxValue ?? undefined) : undefined}
      step={field.valueType === 'number' ? (field.stepValue ?? undefined) : undefined}
      placeholder={field.slug === 'warranty' ? 'e.g. 1 year, 2 years' : undefined}
      value={val === undefined || val === null ? '' : String(val)}
      onBlur={() => setTouched(true)}
      onChange={(e) =>
        onSetSpec(field.slug, field.valueType === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)
      }
    />
  );
}
