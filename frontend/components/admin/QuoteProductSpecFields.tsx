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
        if (field.valueType === 'select' && field.options.length > 0) {
          return (
            <FormSelect
              key={field.slug}
              label={label}
              required={field.isRequired}
              value={String(val ?? '')}
              onChange={(e) => setSpec(field.slug, e.target.value)}
            >
              <option value="">Select...</option>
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
