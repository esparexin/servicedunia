import { z } from 'zod';
import { type QuoteProductSort } from '../quote-enums.js';
import { objectIdSchema } from './common.js';
import { publicQuoteProductSortSchema, quoteSlugSchema } from './quote-catalogue.js';

export type SpecFilterMap = Record<string, string[]>;

const MAX_SPEC_FILTER_KEYS = 10;
const MAX_SPEC_FILTER_VALUES = 10;
const SAFE_SPEC_KEY_RE = /^[a-z0-9][a-z0-9_-]{0,99}$/;

function decodeSpecValues(valuesRaw: string, initial: string[] = []): string[] {
  const seen = new Set<string>(initial);
  for (const token of valuesRaw.split(',')) {
    if (seen.size >= MAX_SPEC_FILTER_VALUES) break;
    if (!token) continue;
    try {
      const val = decodeURIComponent(token).trim();
      if (val && val.length <= 100) seen.add(val);
    } catch {
      continue;
    }
  }
  return [...seen].sort();
}

function decodeSpecPairKey(rawKey: string): string | null {
  try {
    const key = decodeURIComponent(rawKey).trim().toLowerCase();
    return SAFE_SPEC_KEY_RE.test(key) ? key : null;
  } catch {
    return null;
  }
}

/** Parses URL-encoded `key=val1,val2;key2=val3` spec filters into a bounded map. */
export function parseSpecFilters(raw?: string): SpecFilterMap {
  if (!raw?.trim()) return {};
  const result: SpecFilterMap = {};
  let keyCount = 0;

  for (const pair of raw.split(';')) {
    if (keyCount >= MAX_SPEC_FILTER_KEYS) break;
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = decodeSpecPairKey(pair.slice(0, eqIndex));
    if (!key) continue;

    const vals = decodeSpecValues(pair.slice(eqIndex + 1), result[key]);
    if (vals.length === 0) continue;
    if (!result[key]) keyCount += 1;
    result[key] = vals;
  }
  return result;
}

/** Deterministically serializes spec filters into a bounded query string token. */
export function encodeSpecFilters(map: SpecFilterMap): string | undefined {
  const keys = Object.keys(map)
    .map((k) => k.trim().toLowerCase())
    .filter((k) => SAFE_SPEC_KEY_RE.test(k) && (map[k]?.length ?? 0) > 0)
    .sort()
    .slice(0, MAX_SPEC_FILTER_KEYS);

  const encoded = keys
    .map((key) => {
      const vals = [...new Set((map[key] ?? []).map((v) => v.trim()).filter(Boolean))]
        .sort()
        .slice(0, MAX_SPEC_FILTER_VALUES);
      if (vals.length === 0) return '';
      return `${encodeURIComponent(key)}=${vals.map(encodeURIComponent).join(',')}`;
    })
    .filter(Boolean);

  return encoded.length > 0 ? encoded.join(';') : undefined;
}

/** Toggles a single spec attribute filter value cleanly. */
export function toggleSpecFilterValue(
  current: SpecFilterMap,
  key: string,
  value: string,
): SpecFilterMap {
  const normalizedKey = key.trim().toLowerCase();
  const normalizedValue = value.trim();
  if (!SAFE_SPEC_KEY_RE.test(normalizedKey) || !normalizedValue) return current;
  const existing = current[normalizedKey] ?? [];
  const nextVals = existing.includes(normalizedValue)
    ? existing.filter((v) => v !== normalizedValue)
    : [...existing, normalizedValue];
  const next = { ...current };
  if (nextVals.length > 0) next[normalizedKey] = nextVals.sort();
  else delete next[normalizedKey];
  return next;
}

export const publicFacetQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    brandId: objectIdSchema.optional(),
    categoryId: objectIdSchema.optional(),
    brandSlug: quoteSlugSchema.optional(),
    categorySlug: quoteSlugSchema.optional(),
    specs: z.string().trim().max(500).optional(),
  })
  .strict();

export const publicAttributeFacetOptionSchema = z
  .object({
    value: z.string(),
    label: z.string(),
    count: z.number().int().nonnegative(),
  })
  .strict();

export const publicAttributeFacetSchema = z
  .object({
    slug: z.string(),
    name: z.string(),
    valueType: z.string(),
    unitSymbol: z.string().nullable(),
    sortOrder: z.number().int(),
    values: z.array(publicAttributeFacetOptionSchema),
  })
  .strict();

export const publicCatalogueFacetsResponseSchema = z
  .object({
    attributes: z.array(publicAttributeFacetSchema),
  })
  .strict();

export interface QuoteCatalogueRouteState {
  isListing: boolean;
  viewAll: boolean;
  q: string;
  category: string;
  brand: string;
  specs: string;
  sort?: QuoteProductSort;
  page: number;
}

type RawParams = URLSearchParams | Record<string, string | string[] | undefined> | undefined | null;

function readQueryParam(params: RawParams, key: string): string {
  if (!params) return '';
  if (params instanceof URLSearchParams) return params.get(key) ?? '';
  const val = params[key];
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

/**
 * Validated parser separating `/quote` discovery mode from filtered product listings
 * across Next.js SSR `searchParams` and client `URLSearchParams`.
 */
export function parseQuoteCatalogueRouteState(params: RawParams): QuoteCatalogueRouteState {
  const q = readQueryParam(params, 'q').trim().slice(0, 100);
  const catParsed = quoteSlugSchema.safeParse(
    readQueryParam(params, 'category') || readQueryParam(params, 'categorySlug'),
  );
  const brandParsed = quoteSlugSchema.safeParse(readQueryParam(params, 'brand'));
  const specs = encodeSpecFilters(parseSpecFilters(readQueryParam(params, 'specs'))) ?? '';
  const sortParsed = publicQuoteProductSortSchema.safeParse(readQueryParam(params, 'sort').trim());
  const viewAll = readQueryParam(params, 'view').trim().toLowerCase() === 'all';
  const rawPage = Number(readQueryParam(params, 'page').trim());
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const category = catParsed.success ? catParsed.data : '';
  const brand = brandParsed.success ? brandParsed.data : '';
  const sort = sortParsed.success ? sortParsed.data : undefined;

  return {
    isListing: Boolean(viewAll || q || category || brand || specs || sort),
    viewAll,
    q,
    category,
    brand,
    specs,
    sort,
    page,
  };
}

export type PublicFacetQuery = z.infer<typeof publicFacetQuerySchema>;
export type PublicAttributeFacetOption = z.infer<typeof publicAttributeFacetOptionSchema>;
export type PublicAttributeFacet = z.infer<typeof publicAttributeFacetSchema>;
export type PublicCatalogueFacetsResponse = z.infer<typeof publicCatalogueFacetsResponseSchema>;
