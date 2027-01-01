/** Resolves Service Desk URL (/desk/* on the active host by default, or NEXT_PUBLIC_DESK_ORIGIN when configured). */
export function buildDeskUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const origin = (process.env.NEXT_PUBLIC_DESK_ORIGIN || '').trim().replace(/\/+$/, '');
  return origin ? `${origin}${normalized}` : `/desk${normalized}`;
}
