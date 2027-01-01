export const VERIFIED_BUSINESS_LOCATION = {
  brandName: 'ServiceDunia',
  placeId: 'ChIJ2SxLO_swrI8RKu_D0DxabMU',
  cid: '14225844540203593514',
  ftid: '0x8fac30fb3b4b2cd9:0xc56c5a3cd0c3ef2a',
  geo: {
    latitude: 16.470461,
    longitude: 79.4328846,
  },
  directionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=ServiceDunia&destination_place_id=ChIJ2SxLO_swrI8RKu_D0DxabMU',
  embedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3826.1002444389123!2d79.4328846!3d16.470461!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8fac30fb3b4b2cd9%3A0xc56c5a3cd0c3ef2a!2sServiceDunia!5e0!3m2!1sen!2sin!4v1798802386520!5m2!1sen!2sin',
  businessProfileUrl: 'https://www.google.com/maps?cid=14225844540203593514',
} as const;

const TRUSTED_MAPS_EMBED_HOSTS = new Set(['www.google.com', 'maps.google.com']);
const TRUSTED_MAPS_LINK_HOSTS = new Set([
  'www.google.com',
  'maps.google.com',
  'google.com',
  'maps.app.goo.gl',
  'goo.gl',
  'g.page',
]);
const RAW_COORDINATE_PAIR_RE = /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/;
const FTID_TOKEN_RE = /0x[0-9a-f]+:0x[0-9a-f]+/gi;

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function hasForeignIdentityToken(parsed: URL, decodedFull: string): boolean {
  const destPlaceId = (parsed.searchParams.get('destination_place_id') || '').trim();
  const queryPlaceId = (parsed.searchParams.get('query_place_id') || '').trim();
  const cid = (parsed.searchParams.get('cid') || '').trim();
  if (destPlaceId && destPlaceId !== VERIFIED_BUSINESS_LOCATION.placeId) return true;
  if (queryPlaceId && queryPlaceId !== VERIFIED_BUSINESS_LOCATION.placeId) return true;
  if (cid && cid !== VERIFIED_BUSINESS_LOCATION.cid) return true;

  const ftids = decodedFull.match(FTID_TOKEN_RE) || [];
  return ftids.some((token) => token.toLowerCase() !== VERIFIED_BUSINESS_LOCATION.ftid);
}

function hasVerifiedIdentitySignal(parsed: URL, decodedFull: string): boolean {
  const destPlaceId = (parsed.searchParams.get('destination_place_id') || '').trim();
  const queryPlaceId = (parsed.searchParams.get('query_place_id') || '').trim();
  const cid = (parsed.searchParams.get('cid') || '').trim();
  if (destPlaceId === VERIFIED_BUSINESS_LOCATION.placeId) return true;
  if (queryPlaceId === VERIFIED_BUSINESS_LOCATION.placeId) return true;
  if (cid === VERIFIED_BUSINESS_LOCATION.cid) return true;
  if (decodedFull.toLowerCase().includes(VERIFIED_BUSINESS_LOCATION.ftid)) return true;

  const dest = (parsed.searchParams.get('destination') || '').trim().toLowerCase();
  const query = (parsed.searchParams.get('query') || '').trim().toLowerCase();
  const path = decodeSafe(parsed.pathname).toLowerCase();
  return dest.includes('servicedunia') || query.includes('servicedunia') || path.includes('servicedunia');
}

/** Validates an optional Google Maps embed URL against trusted Google hosts and embed paths. */
export function isTrustedGoogleMapsEmbedUrl(value?: string | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !TRUSTED_MAPS_EMBED_HOSTS.has(parsed.hostname)) return false;
    if (parsed.pathname.startsWith('/maps/embed')) return true;
    return parsed.pathname === '/maps' && parsed.searchParams.get('output') === 'embed';
  } catch {
    return false;
  }
}

/** Validates an optional Google Maps or Google Business Profile HTTPS link against trusted Google domains. */
export function isValidGoogleMapsLink(value?: string | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && TRUSTED_MAPS_LINK_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

/** Verifies that an optional Google Maps link identifies the ServiceDunia listing rather than raw coordinates or another Place ID. */
export function isVerifiedServiceDuniaMapsUrl(value?: string | null): boolean {
  if (!value || !value.trim()) return true;
  if (!isValidGoogleMapsLink(value)) return false;
  const parsed = new URL(value.trim());
  const decodedFull = decodeSafe(parsed.href);
  if (hasForeignIdentityToken(parsed, decodedFull)) return false;

  const dest = (parsed.searchParams.get('destination') || '').trim();
  const query = (parsed.searchParams.get('query') || '').trim();
  if (RAW_COORDINATE_PAIR_RE.test(dest) && !parsed.searchParams.get('destination_place_id')) return false;
  if (RAW_COORDINATE_PAIR_RE.test(query) && !parsed.searchParams.get('query_place_id')) return false;

  return hasVerifiedIdentitySignal(parsed, decodedFull);
}

/** Verifies that an optional Google Maps embed URL embeds the verified ServiceDunia listing rather than raw coordinates or another business. */
export function isVerifiedServiceDuniaEmbedUrl(value?: string | null): boolean {
  if (!value || !value.trim()) return true;
  if (!isTrustedGoogleMapsEmbedUrl(value)) return false;
  const parsed = new URL(value.trim());
  const decodedFull = decodeSafe(parsed.href);
  if (hasForeignIdentityToken(parsed, decodedFull)) return false;

  if (parsed.pathname === '/maps' && parsed.searchParams.get('output') === 'embed') {
    const q = (parsed.searchParams.get('q') || '').trim();
    if (!q || RAW_COORDINATE_PAIR_RE.test(q)) return false;
  }
  return decodedFull.toLowerCase().includes(VERIFIED_BUSINESS_LOCATION.ftid) && decodedFull.toLowerCase().includes('servicedunia');
}

/** Verifies that an optional Google Business Profile URL identifies the ServiceDunia listing. */
export function isVerifiedServiceDuniaProfileUrl(value?: string | null): boolean {
  if (!value || !value.trim()) return true;
  if (!isValidGoogleMapsLink(value)) return false;
  const parsed = new URL(value.trim());
  const decodedFull = decodeSafe(parsed.href);
  if (hasForeignIdentityToken(parsed, decodedFull)) return false;
  return hasVerifiedIdentitySignal(parsed, decodedFull);
}
