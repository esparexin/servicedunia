export interface CanonicalQuoteBrand {
  name: string;
  slug: string;
  website: string;
  country: string;
  aliases: readonly string[];
}

export const QUOTE_CANONICAL_BRANDS: readonly CanonicalQuoteBrand[] = [
  {
    name: 'Hanwha Vision',
    slug: 'hanwha-vision',
    website: 'https://www.hanwhavision.com',
    country: 'South Korea',
    aliases: ['hanwha vision', 'hanwha', 'hanwha techwin', 'wisenet', 'samsung techwin'],
  },
  {
    name: 'Panasonic',
    slug: 'panasonic',
    website: 'https://security.in.panasonic.com',
    country: 'Japan',
    aliases: ['panasonic', 'panasonic security', 'panasonic corporation'],
  },
  {
    name: 'i-PRO',
    slug: 'i-pro',
    website: 'https://i-pro.com',
    country: 'Japan',
    aliases: ['i-pro', 'ipro', 'i-pro sensing solutions'],
  },
  {
    name: 'Axis Communications',
    slug: 'axis',
    website: 'https://www.axis.com',
    country: 'Sweden',
    aliases: ['axis', 'axis communications', 'axis communications ab'],
  },
  {
    name: 'Honeywell',
    slug: 'honeywell',
    website: 'https://buildings.honeywell.com',
    country: 'USA',
    aliases: ['honeywell', 'honeywell security', 'honeywell commercial security'],
  },
  {
    name: 'Sony',
    slug: 'sony',
    website: 'https://pro.sony',
    country: 'Japan',
    aliases: ['sony', 'sony security', 'sony corporation'],
  },
  {
    name: 'Hikvision',
    slug: 'hikvision',
    website: 'https://www.hikvision.com',
    country: 'China',
    aliases: ['hikvision', 'hikvision digital technology', 'hik vision'],
  },
  {
    name: 'Dahua',
    slug: 'dahua',
    website: 'https://www.dahuasecurity.com',
    country: 'China',
    aliases: ['dahua', 'dahua technology', 'dahua security'],
  },
  {
    name: 'Uniview',
    slug: 'uniview',
    website: 'https://www.uniview.com',
    country: 'China',
    aliases: ['uniview', 'unv', 'uniview technologies', 'uniview/unv', 'uniview (unv)'],
  },
  {
    name: 'Vivotek',
    slug: 'vivotek',
    website: 'https://www.vivotek.com',
    country: 'Taiwan',
    aliases: ['vivotek', 'vivotek inc'],
  },
  {
    name: 'CP PLUS',
    slug: 'cp-plus',
    website: 'https://www.cpplusworld.com',
    country: 'India',
    aliases: ['cp plus', 'cpplus', 'cp-plus', 'cp plus world'],
  },
  {
    name: 'Hi-Focus',
    slug: 'hi-focus',
    website: 'https://hifocuscctv.com',
    country: 'India',
    aliases: ['hi-focus', 'hifocus', 'hi focus', 'hifocus cctv', 'hifocus electronics'],
  },
  {
    name: 'Secureye',
    slug: 'secureye',
    website: 'https://www.secureye.com',
    country: 'India',
    aliases: ['secureye', 'secur eye', 'secureye security'],
  },
  {
    name: 'Sparsh',
    slug: 'sparsh',
    website: 'https://www.sparshsecuritech.com',
    country: 'India',
    aliases: ['sparsh', 'sparsh securitech', 'sparsh cctv', 'samriddhi automations'],
  },
  {
    name: 'Trueview',
    slug: 'trueview',
    website: 'https://trueview.co.in',
    country: 'India',
    aliases: ['trueview', 'true view', 'trueview india'],
  },
  {
    name: 'Godrej Security Solutions',
    slug: 'godrej',
    website: 'https://www.godrejenterprises.com',
    country: 'India',
    aliases: ['godrej', 'godrej security', 'godrej security solutions', 'godrej & boyce'],
  },
  {
    name: 'EZVIZ',
    slug: 'ezviz',
    website: 'https://www.ezviz.com',
    country: 'China',
    aliases: ['ezviz', 'ezviz life'],
  },
  {
    name: 'TP-Link',
    slug: 'tp-link',
    website: 'https://www.tp-link.com',
    country: 'China',
    aliases: ['tp-link', 'tplink', 'tp link', 'tp-link tapo', 'tp-link vigi', 'tapo', 'vigi'],
  },
  {
    name: 'Reolink',
    slug: 'reolink',
    website: 'https://reolink.com',
    country: 'Hong Kong',
    aliases: ['reolink', 'reolink innovation'],
  },
] as const;

export const AMBIGUOUS_QUOTE_BRAND_ALIASES: ReadonlyMap<
  string,
  { candidateSlugs: readonly string[]; reason: string }
> = new Map([
  [
    'panasonic / i-pro',
    {
      candidateSlugs: ['panasonic', 'i-pro'],
      reason: "References both Panasonic and i-PRO. Specify either 'Panasonic' or 'i-PRO'.",
    },
  ],
  [
    'panasonic/i-pro',
    {
      candidateSlugs: ['panasonic', 'i-pro'],
      reason: "References both Panasonic and i-PRO. Specify either 'Panasonic' or 'i-PRO'.",
    },
  ],
  [
    'panasonic & i-pro',
    {
      candidateSlugs: ['panasonic', 'i-pro'],
      reason: "References both Panasonic and i-PRO. Specify either 'Panasonic' or 'i-PRO'.",
    },
  ],
]);

export type QuoteBrandResolutionResult =
  | { status: 'canonical'; brand: CanonicalQuoteBrand }
  | { status: 'alias'; brand: CanonicalQuoteBrand; matchedAlias: string }
  | { status: 'ambiguous'; rawInput: string; candidateSlugs: readonly string[]; reason: string }
  | { status: 'unresolved'; rawInput: string };

export function normalizeQuoteBrandLookupKey(str: string): string {
  return str.trim().toLowerCase().replace(/\s+/g, ' ');
}

const CANONICAL_BY_SLUG = new Map(QUOTE_CANONICAL_BRANDS.map((b) => [b.slug, b]));
const CANONICAL_BY_NAME = new Map(
  QUOTE_CANONICAL_BRANDS.map((b) => [normalizeQuoteBrandLookupKey(b.name), b]),
);
const ALIAS_TO_BRAND = new Map<string, { brand: CanonicalQuoteBrand; matchedAlias: string }>();
for (const b of QUOTE_CANONICAL_BRANDS) {
  for (const alias of b.aliases) {
    ALIAS_TO_BRAND.set(normalizeQuoteBrandLookupKey(alias), { brand: b, matchedAlias: alias });
  }
}

export function resolveCanonicalQuoteBrand(input: string): QuoteBrandResolutionResult {
  const norm = normalizeQuoteBrandLookupKey(input);
  if (!norm) return { status: 'unresolved', rawInput: input };
  const bySlug = CANONICAL_BY_SLUG.get(norm);
  if (bySlug) return { status: 'canonical', brand: bySlug };
  const byName = CANONICAL_BY_NAME.get(norm);
  if (byName) return { status: 'canonical', brand: byName };
  const ambiguous = AMBIGUOUS_QUOTE_BRAND_ALIASES.get(norm);
  if (ambiguous) return { status: 'ambiguous', rawInput: input, ...ambiguous };
  const aliasMatch = ALIAS_TO_BRAND.get(norm);
  if (aliasMatch) return { status: 'alias', ...aliasMatch };
  return { status: 'unresolved', rawInput: input };
}

export function resolveQuoteBrandFromCatalog<
  T extends { id: string; name: string; slug: string; aliases?: readonly string[] },
>(input: string, catalogBrands: readonly T[]): { match: T; matchedVia: 'slug' | 'name' | 'alias' } | null {
  const norm = normalizeQuoteBrandLookupKey(input);
  if (!norm) return null;
  for (const brand of catalogBrands) {
    if (normalizeQuoteBrandLookupKey(brand.slug) === norm) return { match: brand, matchedVia: 'slug' };
    if (normalizeQuoteBrandLookupKey(brand.name) === norm) return { match: brand, matchedVia: 'name' };
    if (brand.aliases?.some((a) => normalizeQuoteBrandLookupKey(a) === norm)) {
      return { match: brand, matchedVia: 'alias' };
    }
  }
  const fallback = resolveCanonicalQuoteBrand(input);
  if (fallback.status === 'canonical' || fallback.status === 'alias') {
    const matched = catalogBrands.find((b) => b.slug === fallback.brand.slug);
    if (matched) return { match: matched, matchedVia: 'alias' };
  }
  return null;
}
