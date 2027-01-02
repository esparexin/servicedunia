import {
  extractCableLength,
  extractElectricalSpec,
  extractLensOption,
  extractMegapixelOption,
  extractModelTokens,
  extractNightVisionRange,
  extractPortAndChannelSpec,
  extractStorageAndWarrantySpec,
  matchOptionFromText,
  type ExtractionResult,
} from './quote-autofill-patterns.js';
import { cleanSpecificationsForSave, hasSpecValue, isFieldVisiblySatisfied } from './quote-form-validation.js';
import { formatSpecificationValue } from './quote-specs.js';
import type { ResolvedProductFieldDto } from './schemas/quote-form-templates.js';

export interface AutofillBrandRef {
  _id: string;
  name: string;
  slug: string;
  aliases?: readonly string[];
}

export interface AutofillModelRef {
  id: string;
  name: string;
  modelNumber?: string | null;
  mpn?: string | null;
  brandId?: string | null;
}

export interface AutofillUnitRef {
  id: string;
  name: string;
  symbol: string;
  slug: string;
}

export type AutofillSuggestionTarget = 'brandId' | 'modelId' | 'model' | 'mpn' | 'unitId' | 'spec';
export type AutofillSuggestionStatus = 'new' | 'conflict' | 'matched' | 'ambiguous';

export interface AutofillSuggestion {
  key: string;
  target: AutofillSuggestionTarget;
  specSlug?: string;
  label: string;
  value: string | number | boolean | string[];
  displayValue: string;
  status: AutofillSuggestionStatus;
  currentDisplayValue?: string;
  candidates?: Array<{ value: string | number; label: string }>;
  evidence: string;
}

export interface AutofillInput {
  name?: string;
  description?: string;
  model?: string;
  mpn?: string;
  brands?: readonly AutofillBrandRef[];
  models?: readonly AutofillModelRef[];
  units?: readonly AutofillUnitRef[];
  fields?: readonly ResolvedProductFieldDto[];
  resolvedSpecDefaults?: Record<string, unknown>;
  autoDeterminedSlugs?: readonly string[];
  currentValues?: {
    brandId?: string;
    modelId?: string;
    model?: string;
    mpn?: string;
    unitId?: string;
    specifications?: Record<string, unknown>;
  };
}

const OPTION_SYNONYMS: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  'camera-shape': { bullet: ['bullet camera'], dome: ['dome camera'], turret: ['eyeball', 'turret'], ptz: ['ptz camera', 'pan tilt zoom'] },
  'camera-connectivity': { bnc: ['coaxial', 'hdcvi', 'hdtvi', 'ahd'], 'ethernet-ip': ['ip camera', 'rj45', 'poe network'], 'wi-fi': ['wifi', 'wi-fi', 'wireless'], 'sim-4g-5g': ['4g sim', 'lte camera', '4g lte'] },
  'camera-technology': { 'analog-hd': ['hdcvi', 'hd-cvi', 'hdtvi', 'hd-tvi', 'ahd', '4-in-1'], ip: ['network camera', 'ip camera', 'onvif'], 'standalone-wireless': ['wifi camera', '4g camera'] },
  'night-vision-mode': { 'full-color': ['full color', 'full-colour', '24x7 color', 'colorvu', 'guard+', 'full-time color'], 'dual-light': ['smart dual light', 'dual light', 'hybrid light'], 'ir-bw': ['infrared', 'smart ir'] },
  'audio-support': { 'built-in-mic': ['built-in mic', 'built in mic', 'builtin mic', 'integrated mic'], 'two-way-audio': ['two-way audio', '2-way audio', 'mic and speaker', 'mic & speaker'] },
  'weatherproof-rating': { outdoor: ['ip66', 'ip67', 'weatherproof', 'outdoor'], indoor: ['indoor'] },
  'network-device-type': { 'poe-switch': ['poe switch', 'poe+ switch', 'poe desktop switch'], 'poe-injector': ['poe injector'], switch: ['network switch', 'desktop switch', 'ethernet switch'] },
  'port-speed': { '100m': ['10/100', 'fast ethernet', '100mbps'], '1g': ['gigabit', '10/100/1000', '1000mbps'], '2-5g': ['2.5g'], '10g': ['10g sfp', '10gbe'] },
  'video-compression': { 'h265-plus': ['h.265+', 'h265+', 'ultra 265'], h265: ['h.265', 'h265', 'hevc'], h264: ['h.264', 'h264'] },
  'poe-standard': { '802-3af': ['802.3af'], '802-3at': ['802.3at', 'poe+'], '802-3bt': ['802.3bt', 'poe++'] },
  'endurance-rating': { 'surveillance-24x7': ['surveillance', '24x7', 'allframe', 'imageperfect'] },
};

function resolveStatus(
  rawCurrent: unknown,
  candidate: ExtractionResult,
  formatCurrent: (v: unknown) => string,
): Pick<AutofillSuggestion, 'status' | 'currentDisplayValue'> {
  if (candidate.candidates && candidate.candidates.length > 1) return { status: 'ambiguous' };
  if (!hasSpecValue(rawCurrent)) return { status: 'new' };
  const curStr = Array.isArray(rawCurrent) ? [...rawCurrent].map(String).sort().join(',') : String(rawCurrent).trim().toLowerCase();
  const nextStr = Array.isArray(candidate.value) ? [...candidate.value].map(String).sort().join(',') : String(candidate.value).trim().toLowerCase();
  if (curStr === nextStr) return { status: 'matched' };
  return { status: 'conflict', currentDisplayValue: formatCurrent(rawCurrent) || String(rawCurrent) };
}

function detectBrand(text: string, brands: readonly AutofillBrandRef[]): ExtractionResult | null {
  const lower = text.toLowerCase();
  const hits: Array<{ id: string; name: string; len: number }> = [];
  for (const b of brands) {
    const terms = [b.name, ...(b.aliases || [])].map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2);
    let bestLen = 0;
    for (const t of terms) {
      const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s\\-]+');
      if (new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lower) && t.length > bestLen) bestLen = t.length;
    }
    if (bestLen > 0) hits.push({ id: b._id, name: b.name, len: bestLen });
  }
  if (hits.length === 0) return null;
  hits.sort((a, b) => b.len - a.len);
  const top = hits[0]!;
  return {
    value: top.id,
    displayValue: top.name,
    evidence: top.name,
    ...(hits.length > 1 ? { candidates: hits.map((h) => ({ value: h.id, label: h.name })) } : {}),
  };
}

function extractSingleFieldSpec(field: ResolvedProductFieldDto, text: string): ExtractionResult | null {
  if (field.slug === 'resolution' || field.slug === 'max-resolution-supported') return extractMegapixelOption(text, field);
  if (field.slug === 'lens-size') return extractLensOption(text, field);
  if (field.slug === 'ir-night-vision-range') return extractNightVisionRange(text);
  if (field.slug === 'cable-length') return extractCableLength(text);
  const portOrChan = extractPortAndChannelSpec(field.slug, text);
  if (portOrChan) return portOrChan;
  const elec = extractElectricalSpec(field.slug, text);
  if (elec) return elec;
  const stOrWar = extractStorageAndWarrantySpec(field.slug, text, field);
  if (stOrWar) return stOrWar;
  if (field.options.length > 0) return matchOptionFromText(text, field, OPTION_SYNONYMS[field.slug]);
  return null;
}

/** Deterministic, master-data-driven product metadata and specification autofill extractor. */
export function extractProductAutofillSuggestions(input: AutofillInput): AutofillSuggestion[] {
  const fullText = [input.name, input.description, input.model, input.mpn].filter(Boolean).join('\n').trim();
  if (!fullText) return [];
  const cur = input.currentValues || {};
  const suggestions: AutofillSuggestion[] = [];

  const brandHit = input.brands?.length ? detectBrand(fullText, input.brands) : null;
  if (brandHit) {
    const brandName = (v: unknown) => input.brands?.find((b) => b._id === String(v))?.name || String(v);
    suggestions.push({ key: 'brandId', target: 'brandId', label: 'Brand', ...brandHit, ...resolveStatus(cur.brandId, brandHit, brandName) });
  }

  const tokens = extractModelTokens(fullText);
  const matchedModel = input.models?.find((m) =>
    [m.modelNumber, m.mpn, m.name].some((k) => k && fullText.toLowerCase().includes(k.toLowerCase())),
  );
  if (matchedModel) {
    const res: ExtractionResult = { value: matchedModel.id, displayValue: matchedModel.modelNumber || matchedModel.name, evidence: matchedModel.name };
    const modelLabel = (v: unknown) => input.models?.find((m) => m.id === String(v))?.name || String(v);
    suggestions.push({ key: 'modelId', target: 'modelId', label: 'Master Model', ...res, ...resolveStatus(cur.modelId, res, modelLabel) });
  }
  const primaryToken = matchedModel?.modelNumber || tokens[0];
  if (primaryToken) {
    const modelRes: ExtractionResult = { value: primaryToken, displayValue: primaryToken, evidence: primaryToken };
    suggestions.push({ key: 'model', target: 'model', label: 'Model Number', ...modelRes, ...resolveStatus(cur.model, modelRes, String) });
    const mpnToken = matchedModel?.mpn || primaryToken;
    const mpnRes: ExtractionResult = { value: mpnToken, displayValue: mpnToken, evidence: mpnToken };
    suggestions.push({ key: 'mpn', target: 'mpn', label: 'MPN', ...mpnRes, ...resolveStatus(cur.mpn, mpnRes, String) });
  }

  const fields = input.fields || [];
  if (fields.length > 0) {
    const autoSet = new Set(input.autoDeterminedSlugs || []);
    const rawDetected: Record<string, unknown> = {};
    for (const field of fields) {
      if (autoSet.has(field.slug)) continue;
      const hit = extractSingleFieldSpec(field, fullText);
      if (hit && !hit.candidates) rawDetected[field.slug] = hit.value;
    }
    const mergedForVisibility = {
      ...(input.resolvedSpecDefaults || {}),
      ...(cur.specifications || {}),
      ...rawDetected,
    };
    const cleaned = cleanSpecificationsForSave(mergedForVisibility, fields);
    const bySlug = new Map(fields.map((f) => [f.slug, f]));
    for (const field of fields) {
      if (autoSet.has(field.slug)) continue;
      if (!isFieldVisiblySatisfied(field, bySlug, mergedForVisibility)) continue;
      const hit = extractSingleFieldSpec(field, fullText);
      if (!hit) continue;
      const finalValue = !hit.candidates && cleaned[field.slug] !== undefined ? cleaned[field.slug]! : hit.value;
      const candidate: ExtractionResult = { ...hit, value: finalValue as ExtractionResult['value'] };
      const fmtCur = (v: unknown) => formatSpecificationValue(field.slug, v, { unitSymbol: field.unitSymbol });
      suggestions.push({ key: `spec:${field.slug}`, target: 'spec', specSlug: field.slug, label: field.name, ...candidate, ...resolveStatus(cur.specifications?.[field.slug], candidate, fmtCur) });
    }
  }
  return suggestions;
}
