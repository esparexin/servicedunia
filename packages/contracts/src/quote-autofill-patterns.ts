import { normalizeWarrantyForSave, parseWarrantyDuration } from './quote-specs.js';
import type { ResolvedProductFieldDto } from './schemas/quote-form-templates.js';

export interface ExtractionResult {
  value: string | number | boolean | string[];
  displayValue: string;
  evidence: string;
  candidates?: Array<{ value: string | number; label: string }>;
}

const TOKEN_IGNORE_RE = /^(?:[12]\d{3}|1080P|720P|4K|UHD|FHD|HD|MP|MM|GB|TB|MB|KB|MHZ|GHZ|MBPS|KBPS|WATT|WATTS|VOLT|VOLTS|AMP|AMPS|CAT5E|CAT6|CAT6A|HDMI|VGA|BNC|RJ45|USB|NVR|DVR|XVR|CCTV|POE|IP6[5678]|ONVIF|CMOS|NTSC|PAL|DC12V|AC24V|2\.4GHZ|5GHZ)$/i;

export function extractModelTokens(text: string): string[] {
  const cleaned = text.replace(/\bH\.?26[45]\+?\b/gi, ' ').replace(/\b802\.3(?:af|at|bt)\b/gi, ' ');
  const matches = cleaned.match(/\b[A-Z0-9]{1,8}(?:[-_/][A-Z0-9]{1,12}){1,5}\b|\b[A-Z]{2,6}\d{2,}[A-Z0-9]*\b/g) || [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of matches) {
    const token = raw.trim();
    if (!/[A-Z]/i.test(token) || !/\d/.test(token)) continue;
    if (TOKEN_IGNORE_RE.test(token)) continue;
    if (/^\d+(?:\.\d+)?(?:MP|MM|M|V|A|W|GB|TB|CH|X)$/i.test(token)) continue;
    if (/^\d{1,2}[-/]\d{1,2}$/.test(token)) continue;
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(token);
    }
  }
  return out;
}

function toCandidateResult(
  candidates: ReadonlyArray<{ value: string; label: string; evidence: string }>,
): ExtractionResult | null {
  const first = candidates[0];
  if (!first) return null;
  return {
    value: first.value,
    displayValue: first.label,
    evidence: first.evidence,
    ...(candidates.length > 1 ? { candidates: candidates.map((c) => ({ value: c.value, label: c.label })) } : {}),
  };
}

export function matchOptionFromText(
  text: string,
  field: ResolvedProductFieldDto,
  synonyms: Readonly<Record<string, readonly string[]>> = {},
): ExtractionResult | null {
  const rawHits: Array<{ value: string; label: string; evidence: string; start: number; end: number }> = [];
  const lower = text.toLowerCase();
  for (const opt of field.options) {
    const phrases = new Set<string>([opt.label.toLowerCase(), opt.value.replace(/-/g, ' ').toLowerCase(), ...(synonyms[opt.value] || [])]);
    let best: { evidence: string; start: number; end: number } | null = null;
    for (const phrase of phrases) {
      if (!phrase || phrase.length < 2) continue;
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s\\-]*');
      const m = new RegExp(`(^|[^a-z0-9])(${escaped})(?=$|[^a-z0-9])`, 'i').exec(lower);
      if (m) {
        const start = m.index + (m[1]?.length || 0);
        const evidence = m[2]!;
        const end = start + evidence.length;
        if (!best || evidence.length > best.evidence.length) best = { evidence, start, end };
      }
    }
    if (best) rawHits.push({ value: opt.value, label: opt.label, ...best });
  }
  const matched = rawHits.filter(
    (cur) => !rawHits.some((o) => o !== cur && o.start <= cur.start && o.end >= cur.end && o.evidence.length > cur.evidence.length),
  );
  if (matched.length === 0) return null;
  if (field.valueType === 'multi_select') {
    return {
      value: matched.map((m) => m.value),
      displayValue: matched.map((m) => m.label).join(', '),
      evidence: matched.map((m) => m.evidence).join(', '),
    };
  }
  return toCandidateResult(matched);
}

export function extractMegapixelOption(text: string, field: ResolvedProductFieldDto): ExtractionResult | null {
  const candidates: Array<{ value: string; label: string; evidence: string }> = [];
  const mpRe = /\b(\d+(?:\.\d+)?)\s*(?:mp|mega\s*pixels?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = mpRe.exec(text)) !== null) {
    const rawNum = m[1]!;
    const slugHint = rawNum.replace('.', '-');
    const labelNumRe = new RegExp(`(?:^|[^0-9.])${rawNum.replace('.', '\\.')}\\s*mp\\b`, 'i');
    const opt = field.options.find(
      (o) => o.value === `${slugHint}mp` || o.value.startsWith(`${slugHint}mp-`) || labelNumRe.test(o.label),
    );
    if (opt && !candidates.some((c) => c.value === opt.value)) {
      candidates.push({ value: opt.value, label: opt.label, evidence: m[0].trim() });
    }
  }
  if (candidates.length === 0 && /\b(?:8mp|4k|uhd)\b/i.test(text)) {
    const opt4k = field.options.find((o) => o.value === '8mp-4k');
    if (opt4k) candidates.push({ value: opt4k.value, label: opt4k.label, evidence: '4K / 8MP' });
  }
  if (candidates.length === 0 && /\b1080p\b/i.test(text)) {
    const opt2 = field.options.find((o) => o.value === '1080p' || o.value === '2mp');
    if (opt2) candidates.push({ value: opt2.value, label: opt2.label, evidence: '1080p' });
  }
  return toCandidateResult(candidates);
}

export function extractLensOption(text: string, field: ResolvedProductFieldDto): ExtractionResult | null {
  const candidates: Array<{ value: string; label: string; evidence: string }> = [];
  const lensRe = /\b(\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?)\s*mm\b(?:\s*(?:fixed|varifocal|motorized)?\s*lens)?/gi;
  let m: RegExpExecArray | null;
  while ((m = lensRe.exec(text)) !== null) {
    const pre = text.slice(Math.max(0, m.index - 18), m.index);
    if (/[x×]\s*$/i.test(pre)) continue;
    const normNum = m[1]!.replace(/\s+/g, '').replace(/\./g, '-');
    const opt = field.options.find((o) => o.value === `${normNum}mm` || o.value.startsWith(`${normNum}mm-`));
    if (opt && !candidates.some((c) => c.value === opt.value)) {
      candidates.push({ value: opt.value, label: opt.label, evidence: m[0].trim() });
    }
  }
  return toCandidateResult(candidates);
}

export function extractNightVisionRange(text: string): ExtractionResult | null {
  const patterns = [
    /\b(?:ir|night\s*vision|illuminat(?:or|ion)|smart\s*dual\s*light|color\s*night|white\s*light)(?:\s+\w+){0,4}?\s+(\d{1,3})\s*(?:m|mtrs?|meters?)\b/i,
    /\b(\d{1,3})\s*(?:m|mtrs?|meters?)\s*(?:ir|night\s*vision|ir\s*range|ir\s*distance|illuminat)/i,
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n >= 5 && n <= 500) {
        return { value: n, displayValue: `${n} m`, evidence: m[0].trim() };
      }
    }
  }
  return null;
}

export function extractCableLength(text: string): ExtractionResult | null {
  const m = /\b(\d+(?:\.\d+)?)\s*(?:m|mtrs?|meters?)\b(?:\s*(?:roll|coil|cable|cord|length|cat6|hdmi|coaxial))?/i.exec(text);
  if (!m) return null;
  const ctx = text.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20);
  if (/\b(?:ir|night\s*vision|illuminat)\b/i.test(ctx)) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 && n <= 1000 ? { value: n, displayValue: `${n} m`, evidence: m[0].trim() } : null;
}

function numResult(re: RegExp, text: string, opts: { unit?: string; min?: number; max?: number } = {}): ExtractionResult | null {
  const m = re.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || (opts.min !== undefined && n < opts.min) || (opts.max !== undefined && n > opts.max)) return null;
  return { value: n, displayValue: opts.unit ? `${n} ${opts.unit}` : String(n), evidence: m[0].trim() };
}

export function extractPortAndChannelSpec(slug: string, text: string): ExtractionResult | null {
  if (slug === 'channels' || slug === 'output-channels') {
    return numResult(/\b(\d{1,3})\s*(?:-|\s)?(?:ch|channels?)\b/i, text, { unit: 'Ch', min: 1, max: 256 });
  }
  if (slug === 'poe-ports') {
    return (
      numResult(/\b(\d{1,3})\s*(?:-|\s)?(?:poe\+?\s*(?:\(\s*af\/at\s*\)\s*)?ports?|ports?\s*poe)\b/i, text, { min: 0, max: 128 }) ||
      numResult(/\bwith\s+(\d{1,3})\s+poe\+?\b/i, text, { min: 0, max: 128 })
    );
  }
  if (slug === 'uplink-ports') {
    return numResult(/\b(\d{1,2})\s*(?:x\s*)?(?:\w+\s+){0,2}?uplink(?:\s+ports?)?\b/i, text, { min: 0, max: 16 });
  }
  if (slug === 'port-count') {
    const explicit = numResult(/\b(\d{1,3})\s*(?:-|\s)?ports?\b(?!\s*(?:poe|uplink|sfp))/i, text, { min: 1, max: 128 });
    if (explicit) return explicit;
    const poe = /\b(\d{1,3})\s*(?:-|\s)?poe\+?\s*ports?\b/i.exec(text);
    const up = /\b(\d{1,2})\s*(?:\w+\s+){0,2}?uplink/i.exec(text);
    if (poe && up) {
      const total = Number(poe[1]) + Number(up[1]);
      return { value: total, displayValue: String(total), evidence: `${poe[0].trim()} + ${up[0].trim()}` };
    }
  }
  return null;
}

export function extractElectricalSpec(slug: string, text: string): ExtractionResult | null {
  if (slug === 'output-voltage') return numResult(/\b(\d+(?:\.\d+)?)\s*(?:v\s*dc|vdc|v)\b/i, text, { unit: 'V' });
  if (slug === 'current-rating') return numResult(/\b(\d+(?:\.\d+)?)\s*(?:amps?|a)\b(?![a-z])/i, text, { unit: 'A' });
  if (slug === 'poe-budget-watts') {
    return (
      numResult(/\b(?:poe\s*(?:power\s*)?budget|total\s*poe\s*power)\s*(?:of|:|-)?\s*(\d+(?:\.\d+)?)\s*w(?:atts?)?\b/i, text, { unit: 'W' }) ||
      numResult(/\b(\d+(?:\.\d+)?)\s*w(?:atts?)?\s*(?:poe\s*(?:budget|power))/i, text, { unit: 'W' })
    );
  }
  if (slug === 'wattage' || slug === 'psu-wattage') return numResult(/\b(\d+(?:\.\d+)?)\s*(?:w|watts?)\b/i, text, { unit: 'W' });
  if (slug === 'sata-hdd-bays') {
    return numResult(/\b(\d{1,2})\s*(?:sata(?:\s+interface|\s+ports?)?|hdd\s*(?:bays?|slots?|interfaces?))\b/i, text);
  }
  return null;
}

export function extractStorageAndWarrantySpec(slug: string, text: string, field: ResolvedProductFieldDto): ExtractionResult | null {
  if (slug === 'warranty') {
    const m = /\b(\d+\s*(?:years?|yrs?|months?|mos?))\s*(?:manufacturer|brand|official)?\s*warranty\b/i.exec(text)
      || /\bwarranty\b(?:\s*[:\-]?\s*|\s+\w+\s+)(\d+\s*(?:years?|yrs?|months?|mos?))\b/i.exec(text);
    const rawDur = m?.[1];
    if (rawDur && parseWarrantyDuration(rawDur)) {
      const normalized = normalizeWarrantyForSave(rawDur);
      return { value: normalized, displayValue: normalized, evidence: m![0].trim() };
    }
    return null;
  }
  if (slug === 'ip-rating') {
    const m = /\b(ip6[5678])\b/i.exec(text);
    if (!m) return null;
    const opt = field.options.find((o) => o.value === m[1]!.toLowerCase());
    return opt ? { value: opt.value, displayValue: opt.label, evidence: m[0].trim() } : null;
  }
  if (slug === 'max-storage-capacity-tb') {
    const m = /\b(?:up\s*to|max\.?)\s*(\d{1,2})\s*tb\b/i.exec(text);
    return m ? { value: Number(m[1]), displayValue: `${m[1]} TB`, evidence: m[0].trim() } : null;
  }
  if (slug === 'storage-capacity' || slug === 'storage-slot') {
    const re = /\b(\d{1,4})\s*(tb|gb)\b/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const optVal = `${m[1]}${m[2]!.toLowerCase()}`;
      const opt = field.options.find((o) => o.value === optVal);
      if (opt) return { value: opt.value, displayValue: opt.label, evidence: m[0].trim() };
    }
  }
  return null;
}
