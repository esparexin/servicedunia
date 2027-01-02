'use client';

import { useEffect, useState } from 'react';
import {
  isFieldVisiblySatisfied,
  type ResolvedProductFieldDto,
} from '@servicedunia/contracts';
import { resolveAdminProductForm } from '@/lib/quote-master-api';
import { FormInput, FormSelect } from '@/components/ui/FormField';

export function QuoteProductSpecFields({
  token,
  categoryIds,
  templateId,
  specifications,
  onChange,
}: {
  token: string;
  categoryIds: string[];
  templateId?: string | null;
  specifications: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const [fields, setFields] = useState<ResolvedProductFieldDto[]>([]);
  const catKey = categoryIds.join(',');

  useEffect(() => {
    if (!token || (!catKey && !templateId)) return;
    const controller = new AbortController();
    resolveAdminProductForm(token, catKey ? catKey.split(',') : [], templateId, controller.signal)
      .then((res) => !controller.signal.aborted && setFields(res.fields || []))
      .catch(() => {});
    return () => controller.abort();
  }, [token, catKey, templateId]);

  const bySlug = new Map(fields.map((f) => [f.slug, f]));
  const visible = fields.filter((f) => isFieldVisiblySatisfied(f, bySlug, specifications));

  if (visible.length === 0) {
    return (
      <p className="text-xs text-[var(--brand-muted)]">
        Select a category or form template above to load dynamic technical specification fields.
      </p>
    );
  }

  const setSpec = (slug: string, val: unknown) => onChange({ ...specifications, [slug]: val });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {visible.map((field) => {
        const val = specifications[field.slug];
        const label = field.unitSymbol ? `${field.name} (${field.unitSymbol})` : field.name;
        if (field.valueType === 'boolean') {
          return (
            <label key={field.slug} className="inline-flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => setSpec(field.slug, e.target.checked)}
                className="w-4 h-4 rounded border-[var(--brand-border-strong)]"
              />
              <span>{label}</span>
            </label>
          );
        }
        if (field.valueType === 'multi_select' && field.options.length > 0) {
          const selected = Array.isArray(val) ? val.map(String) : val ? [String(val)] : [];
          const legacySelected = selected.filter((v) => !field.options.some((o) => o.value === v));
          return (
            <fieldset key={field.slug} className="sm:col-span-2 space-y-1.5 rounded-lg border border-[var(--brand-border)] p-2.5">
              <legend className="px-1 text-xs font-semibold text-[var(--brand-text)]">
                {label}{field.isRequired ? ' *' : ''}
              </legend>
              <div className="flex flex-wrap gap-2">
                {[...field.options, ...legacySelected.map((v) => ({ value: v, label: `${v} (legacy value)` }))].map((opt) => {
                  const checked = selected.includes(opt.value);
                  return (
                    <label key={opt.value} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--brand-border)] px-2.5 py-1 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...selected, opt.value]
                            : selected.filter((v) => v !== opt.value);
                          setSpec(field.slug, Array.from(new Set(next)));
                        }}
                        className="h-4 w-4 rounded border-[var(--brand-border-strong)]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        }
        if ((field.valueType === 'select' || field.valueType === 'text') && field.options.length > 0) {
          const current = val === undefined || val === null ? '' : String(val);
          const hasCustom = Boolean(current) && !field.options.some((opt) => opt.value === current);
          return (
            <FormSelect
              key={field.slug}
              label={label}
              required={field.isRequired}
              value={current}
              onChange={(e) => setSpec(field.slug, e.target.value)}
            >
              <option value="">Select...</option>
              {hasCustom && <option value={current}>{current} (legacy value)</option>}
              {field.options.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </FormSelect>
          );
        }
        return (
          <FormInput
            key={field.slug}
            label={label}
            required={field.isRequired}
            type={field.valueType === 'number' ? 'number' : 'text'}
            placeholder={field.slug === 'warranty' ? 'e.g. 6 months, 12 months, 1 year, 2 years' : undefined}
            value={val === undefined || val === null ? '' : String(val)}
            onChange={(e) =>
              setSpec(
                field.slug,
                field.valueType === 'number'
                  ? e.target.value === ''
                    ? ''
                    : Number(e.target.value)
                  : e.target.value,
              )
            }
          />
        );
      })}
    </div>
  );
}
