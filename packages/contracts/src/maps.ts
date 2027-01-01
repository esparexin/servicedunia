export const VERIFIED_BUSINESS_LOCATION = {
  brandName: 'ServiceDunia',
  placeId: 'ChIJ2SxLO_swrI8RKu_D0DxabMU',
  cid: '14225844540203593514',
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

export const LEGACY_GOOGLE_MAPS_URLS: ReadonlySet<string> = new Set([
  'https://www.google.com/maps/search/?api=1&query=16.4789,79.4357',
  'https://www.google.com/maps/search/?api=1&query=16.470440762015613,79.43290008632346',
  'https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346',
]);

export const LEGACY_GOOGLE_MAPS_EMBED_URLS: ReadonlySet<string> = new Set([
  'https://maps.google.com/maps?q=16.470440762015613,79.43290008632346&z=16&output=embed',
  'https://www.google.com/maps?q=16.470440762015613,79.43290008632346&z=16&output=embed',
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3826.1001431849336!2d79.43030967587501!3d16.470466128570543!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8fac30fb3b4b2cd9%3A0xc56c5a3cd0c3ef2a!2sServiceDunia!5e0!3m2!1sen!2sin!4v1798302129656!5m2!1sen!2sin',
]);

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

/** Detects legacy or coordinate-only Google Maps links lacking a business Place ID. */
export function isLegacyGoogleMapsUrl(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (LEGACY_GOOGLE_MAPS_URLS.has(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    if (!TRUSTED_MAPS_EMBED_HOSTS.has(parsed.hostname)) return false;
    if (parsed.pathname.startsWith('/maps/dir')) {
      const dest = (parsed.searchParams.get('destination') || '').trim();
      const placeId = (parsed.searchParams.get('destination_place_id') || '').trim();
      return RAW_COORDINATE_PAIR_RE.test(dest) && !placeId;
    }
    if (parsed.pathname.startsWith('/maps/search')) {
      const query = (parsed.searchParams.get('query') || '').trim();
      const placeId = (parsed.searchParams.get('query_place_id') || '').trim();
      return RAW_COORDINATE_PAIR_RE.test(query) && !placeId;
    }
    return false;
  } catch {
    return false;
  }
}

/** Detects legacy coordinate-only or superseded Google Maps embed URLs. */
export function isLegacyGoogleMapsEmbedUrl(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (LEGACY_GOOGLE_MAPS_EMBED_URLS.has(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    if (!TRUSTED_MAPS_EMBED_HOSTS.has(parsed.hostname)) return false;
    if (parsed.pathname === '/maps' && parsed.searchParams.get('output') === 'embed') {
      const q = (parsed.searchParams.get('q') || '').trim();
      return RAW_COORDINATE_PAIR_RE.test(q);
    }
    return false;
  } catch {
    return false;
  }
}
