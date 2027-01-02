import {
  quoteSlugify,
  type MasterAttributeDto,
  type MasterAttributeOption,
  type MasterConditionalRule,
  type TemplateFieldDto,
  type TemplateFieldInput,
} from '@servicedunia/contracts';

/** Formats stored options as `value | label` when distinct from auto-slugified label. */
export function formatAttributeOptionsText(options: readonly MasterAttributeOption[] | null | undefined): string {
  if (!options || options.length === 0) return '';
  return options
    .map((opt) => (opt.value === quoteSlugify(opt.label) ? opt.label : `${opt.value} | ${opt.label}`))
    .join(', ');
}

/**
 * Parses comma/newline option text into `{ value, label }` pairs while preserving
 * existing machine `value`s so renaming a display label never breaks stored specs.
 */
export function parseAttributeOptionsInput(
  raw: string,
  existing: readonly MasterAttributeOption[] = [],
): MasterAttributeOption[] {
  const byValue = new Map(existing.map((o) => [o.value.toLowerCase(), o]));
  const byLabel = new Map(existing.map((o) => [o.label.trim().toLowerCase(), o]));
  const seen = new Set<string>();
  const out: MasterAttributeOption[] = [];

  for (const token of raw.split(/[,\n]/)) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    const pipeIdx = trimmed.indexOf('|');
    const explicitVal = pipeIdx > 0 ? quoteSlugify(trimmed.slice(0, pipeIdx)) : '';
    const label = pipeIdx > 0 ? trimmed.slice(pipeIdx + 1).trim() : trimmed;
    if (!label) continue;
    const existingMatch =
      (explicitVal && byValue.get(explicitVal.toLowerCase())) ||
      byValue.get(trimmed.toLowerCase()) ||
      byLabel.get(label.toLowerCase());
    const value = explicitVal || existingMatch?.value || quoteSlugify(label) || label.toLowerCase();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push({ value, label });
  }
  return out;
}

export function formatConditionalRuleValue(rule: MasterConditionalRule | null | undefined): string {
  if (!rule) return '';
  return Array.isArray(rule.value) ? rule.value.join(', ') : String(rule.value);
}

export function buildConditionalRulePayload(draft: {
  dependsOnAttributeSlug: string;
  operator: 'eq' | 'neq' | 'in';
  valueText: string;
}): MasterConditionalRule | null {
  const slug = quoteSlugify(draft.dependsOnAttributeSlug);
  const raw = draft.valueText.trim();
  if (!slug || !raw) return null;
  if (draft.operator === 'in') {
    const values = raw.split(',').map((s) => s.trim()).filter(Boolean);
    return values.length > 0 ? { dependsOnAttributeSlug: slug, operator: 'in', value: values } : null;
  }
  return { dependsOnAttributeSlug: slug, operator: draft.operator, value: raw };
}

export function parseDefaultSpecValue(raw: string, valueType: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (valueType === 'boolean') return trimmed === 'true' || trimmed === '1' || trimmed === 'yes';
  if (valueType === 'number') {
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  }
  if (valueType === 'multi_select') {
    const vals = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    return vals.length > 0 ? vals : null;
  }
  return trimmed;
}

export function formatDefaultSpecValue(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (Array.isArray(val)) return val.map(String).join(', ');
  return String(val);
}

export interface TemplateFieldFormState {
  attributeId: string;
  section: 'essential' | 'additional';
  isRequired: boolean;
  isVariantOption: boolean;
  labelOverride: string;
  sortOrder: number;
  defaultValueText: string;
  unitIdOverride: string | null;
  optionsOverrideText: string;
  existingOptionsOverride: MasterAttributeOption[] | null;
  conditionalRuleOverride: MasterConditionalRule | null;
}

export function mapTemplateFieldsToDrafts(fields: readonly TemplateFieldDto[]): TemplateFieldFormState[] {
  return fields.map((f) => ({
    attributeId: f.attributeId,
    section: f.section,
    isRequired: f.isRequired,
    isVariantOption: f.isVariantOption,
    labelOverride: f.labelOverride || '',
    sortOrder: f.sortOrder,
    defaultValueText: formatDefaultSpecValue(f.defaultValue),
    unitIdOverride: f.unitIdOverride ?? null,
    optionsOverrideText: formatAttributeOptionsText(f.optionsOverride),
    existingOptionsOverride: f.optionsOverride ?? null,
    conditionalRuleOverride: f.conditionalRuleOverride ?? null,
  }));
}

export function buildTemplateFieldsPayload(
  fields: readonly TemplateFieldFormState[],
  attributes: readonly MasterAttributeDto[],
): TemplateFieldInput[] {
  const attrMap = new Map(attributes.map((a) => [a.id, a]));
  return fields.map((f, idx) => {
    const attr = attrMap.get(f.attributeId);
    const parsedOpts = f.optionsOverrideText.trim()
      ? parseAttributeOptionsInput(f.optionsOverrideText, f.existingOptionsOverride ?? attr?.options ?? [])
      : [];
    return {
      attributeId: f.attributeId,
      section: f.section,
      isRequired: f.isRequired,
      isVariantOption: f.isVariantOption,
      sortOrder: f.sortOrder ?? idx,
      labelOverride: f.labelOverride.trim() || null,
      defaultValue: parseDefaultSpecValue(f.defaultValueText, attr?.valueType || 'text'),
      unitIdOverride: f.unitIdOverride || null,
      optionsOverride: parsedOpts.length > 0 ? parsedOpts : null,
      conditionalRuleOverride: f.conditionalRuleOverride || null,
    };
  });
}
