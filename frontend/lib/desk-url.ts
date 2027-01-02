/** Resolves Service Desk URL (/desk/* on the active host by default, or NEXT_PUBLIC_DESK_ORIGIN when configured). */
export function buildDeskUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const origin = (process.env.NEXT_PUBLIC_DESK_ORIGIN || '').trim().replace(/\/+$/, '');
  return origin ? `${origin}${normalized}` : `/desk${normalized}`;
}

/** Resolves primary admin URL when navigating away from a dedicated desk.* host. */
export function buildMainSiteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (!siteOrigin || typeof window === 'undefined') return normalized;
  return window.location.hostname.startsWith('desk.') ? `${siteOrigin}${normalized}` : normalized;
}
