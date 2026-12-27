export const CANONICAL_SITE_URL = 'https://www.servicedunia.com' as const;
export const DESK_SITE_URL = 'https://desk.servicedunia.com' as const;

const LEGACY_APEX_ORIGIN = 'https://servicedunia.com';
const CANONICAL_HOST = new URL(CANONICAL_SITE_URL).hostname;
const LEGACY_APEX_HOST = new URL(LEGACY_APEX_ORIGIN).hostname;
const BLOCKED_CANONICAL_PREFIX_RE = /^\/(admin|desk|jobsheet|api)(\/|$)/i;

function parseSiteUrl(trimmed: string): { host: string; pathOnly: string } | null {
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== 'https:' ||
    parsed.port !== '' ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    (parsed.hostname !== CANONICAL_HOST && parsed.hostname !== LEGACY_APEX_HOST)
  ) {
    return null;
  }
  return {
    host: parsed.hostname,
    pathOnly: `${parsed.pathname || '/'}${parsed.search}${parsed.hash}`,
  };
}

function extractPermittedCanonicalPath(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('//')) return null;

  let pathOnly = '';
  if (trimmed.startsWith('/')) {
    pathOnly = trimmed;
  } else {
    const parsed = parseSiteUrl(trimmed);
    if (!parsed) return null;
    pathOnly = parsed.pathOnly;
  }

  return BLOCKED_CANONICAL_PREFIX_RE.test(pathOnly) ? null : pathOnly;
}

/**
 * Validate whether a canonical URL override is either unset, a permitted public
 * site-relative path, or an HTTPS URL on the canonical (or legacy apex) domain.
 */
export function isPermittedCanonicalUrl(value?: string | null): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (!value.trim()) return false;
  return extractPermittedCanonicalPath(value) !== null;
}

/**
 * Normalize a permitted canonical URL while preserving null/undefined semantics:
 * relative paths remain relative; apex URLs are upgraded to the canonical www origin;
 * invalid or blocked URLs return undefined.
 */
export function normalizeCanonicalUrl(value?: string | null): string | undefined {
  if (!value || !value.trim()) return undefined;
  const trimmed = value.trim();
  const pathOnly = extractPermittedCanonicalPath(trimmed);
  if (pathOnly === null) return undefined;
  return trimmed.startsWith('/') ? pathOnly : `${CANONICAL_SITE_URL}${pathOnly}`;
}

/**
 * Resolve an absolute canonical URL on CANONICAL_SITE_URL from a route path and optional override.
 */
export function resolveCanonicalUrl(path: string, override?: string | null): string {
  const normalizedPath = path === '/' ? '/' : `/${path.replace(/^\/+/, '')}`;
  const cleanOverride = normalizeCanonicalUrl(override);
  if (!cleanOverride) return `${CANONICAL_SITE_URL}${normalizedPath}`;
  return cleanOverride.startsWith('/') ? `${CANONICAL_SITE_URL}${cleanOverride}` : cleanOverride;
}

/**
 * Normalize a configured site URL or origin (e.g. PUBLIC_APP_ORIGIN or FRONTEND_REVALIDATE_URL),
 * upgrading legacy https://servicedunia.com references to https://www.servicedunia.com.
 */
export function normalizeConfiguredSiteUrl(value?: string | null, fallback: string = CANONICAL_SITE_URL): string {
  const trimmed = (value || '').trim().replace(/\/+$/, '');
  if (!trimmed) return fallback;
  const parsed = parseSiteUrl(trimmed);
  if (!parsed) return trimmed;
  return parsed.pathOnly === '/' ? CANONICAL_SITE_URL : `${CANONICAL_SITE_URL}${parsed.pathOnly}`;
}
