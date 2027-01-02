import type { MasterAttributeOption, PublicSpecFieldMetaDto } from './schemas/common.js';
import { isFieldVisiblySatisfied } from './quote-form-validation.js';
import {
  DEPRECATED_CAMERA_SPEC_KEYS,
  SPEC_KEY_LABELS,
  SPEC_UNIT_SUFFIX,
  SPEC_VALUE_LABELS,
} from './quote-specs-maps.js';

export type SpecDisplayTier = 'basic' | 'technical';

export interface FormattedSpecRow {
  key: string;
  label: string;
  value: string;
  tier: SpecDisplayTier;
  displayGroup?: string | null;
}

const TECHNICAL_SPEC_KEYS = new Set<string>([
  'camera-technology', 'camera-movement', 'recorder-compatibility', 'bnc-signal-format',
  'wifi-band', 'cellular-network', 'power-supply', 'storage-slot',
  'ip-rating', 'color', 'video-compression', 'display-output', 'recording-bandwidth-mbps',
  'switch-management', 'poe-standard', 'wifi-standard', 'rack-mountable',
  'conductor-material', 'mounting-type', 'endurance-rating', 'storage-interface',
  'storage-form-factor', 'speed-class',
]);

const DURATION_UNIT_RE = /^(\d+(?:\.\d+)?)\s*-?\s*(year|years|yr|yrs|month|months|mo|mos)$/i;

export interface ParsedWarrantyDuration {
  amount: number;
  unit: 'month' | 'year';
}

/** Parses explicit month/year warranty durations; returns null for bare ambiguous numbers or invalid strings. */
export function parseWarrantyDuration(raw: string): ParsedWarrantyDuration | null {
  const trimmed = raw.trim();
  if (!trimmed || /^\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const match = DURATION_UNIT_RE.exec(trimmed);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const unitRaw = (match[2] ?? '').toLowerCase();
  return { amount, unit: unitRaw.startsWith('y') ? 'year' : 'month' };
}

function formatWarrantyDuration(parsed: ParsedWarrantyDuration, capitalize: boolean): string {
  const isWholeYears =
    parsed.unit === 'month' && Number.isInteger(parsed.amount) && parsed.amount >= 12 && parsed.amount % 12 === 0;
  const value = isWholeYears ? parsed.amount / 12 : parsed.amount;
  const unit = isWholeYears ? 'year' : parsed.unit;
  const label = value === 1 ? unit : `${unit}s`;
  return `${value} ${capitalize ? label.charAt(0).toUpperCase() + label.slice(1) : label}`;
}

/** Normalizes valid month/year warranty values to canonical lowercase storage (e.g., "12 months" -> "1 year"). */
export function normalizeWarrantyForSave(raw: string): string {
  const parsed = parseWarrantyDuration(raw);
  return parsed ? formatWarrantyDuration(parsed, false) : raw.trim();
}

function normalizeWarrantyValue(raw: string): string {
  if (/^\d+(?:\.\d+)?$/.test(raw)) return '';
  const parsed = parseWarrantyDuration(raw);
  return parsed ? formatWarrantyDuration(parsed, true) : raw;
}

function titleCaseSlug(raw: string): string {
  return raw
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatSpecificationLabel(key: string): string {
  return SPEC_KEY_LABELS[key] ?? titleCaseSlug(key);
}

function resolveLabelOrUnit(
  key: string,
  str: string,
  options?: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): string | null {
  const mapped = options?.optionLabels?.get(str) ?? SPEC_VALUE_LABELS[key]?.[str];
  if (mapped) return mapped;
  if (key === 'warranty') return normalizeWarrantyValue(str);
  const suffix = options?.unitSymbol ?? SPEC_UNIT_SUFFIX[key];
  if (suffix && /^-?\d+(?:\.\d+)?$/.test(str)) return `${str} ${suffix}`;
  return /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(str) ? titleCaseSlug(str) : null;
}

/** Formats a single stored specification value into a clean customer-facing label. */
export function formatSpecificationValue(
  key: string,
  val: unknown,
  options?: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  const str = String(val).trim();
  if (!str || !/[a-z0-9]/i.test(str)) return '';
  return resolveLabelOrUnit(key, str, options) ?? str;
}

function formatRawValue(
  key: string,
  raw: unknown,
  options?: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): string {
  return Array.isArray(raw)
    ? raw.map((item) => formatSpecificationValue(key, item, options)).filter(Boolean).join(', ')
    : formatSpecificationValue(key, raw, options);
}

/** Formats stored specification key/value pairs using resolved category metadata when available. */
export function formatProductSpecifications(
  specifications: Record<string, unknown> | undefined | null,
  specMetadata?: readonly PublicSpecFieldMetaDto[],
): FormattedSpecRow[] {
  if (!specifications) return [];
  if (specMetadata && specMetadata.length > 0) {
    const bySlug = new Map(specMetadata.map((m) => [m.slug, m]));
    const ordered = [...specMetadata].sort(
      (a, b) => (a.section === b.section ? 0 : a.section === 'essential' ? -1 : 1) || a.sortOrder - b.sortOrder,
    );
    const rows: FormattedSpecRow[] = [];
    for (const meta of ordered) {
      if (meta.isDisplayable === false || meta.autoDetermined) continue;
      if (!isFieldVisiblySatisfied(meta, bySlug, specifications)) continue;
      const raw = specifications[meta.slug];
      if (raw === undefined || raw === null) continue;
      const optMap = new Map((meta.options as readonly MasterAttributeOption[]).map((o) => [o.value, o.label]));
      const value = formatRawValue(meta.slug, raw, { unitSymbol: meta.unitSymbol, optionLabels: optMap });
      if (!value) continue;
      rows.push({
        key: meta.slug,
        label: meta.name,
        value,
        tier: meta.section === 'additional' ? 'technical' : 'basic',
        displayGroup: meta.displayGroup ?? null,
      });
    }
    return rows;
  }

  const isCamera = Boolean(specifications['camera-shape']);
  const rows: FormattedSpecRow[] = [];
  for (const [key, raw] of Object.entries(specifications)) {
    if (isCamera && DEPRECATED_CAMERA_SPEC_KEYS.has(key)) continue;
    if (raw === undefined || raw === null) continue;
    const formattedValue = formatRawValue(key, raw);
    if (!formattedValue) continue;
    rows.push({
      key,
      label: formatSpecificationLabel(key),
      value: formattedValue,
      tier: TECHNICAL_SPEC_KEYS.has(key) ? 'technical' : 'basic',
    });
  }
  return rows;
}

/** Splits formatted spec rows into customer-friendly basic specs and expandable technical details. */
export function partitionSpecificationRows(rows: readonly FormattedSpecRow[]): {
  basic: FormattedSpecRow[];
  technical: FormattedSpecRow[];
} {
  const basic: FormattedSpecRow[] = [];
  const technical: FormattedSpecRow[] = [];
  for (const row of rows) {
    if (row.tier === 'technical') technical.push(row);
    else basic.push(row);
  }
  return { basic, technical };
}
