/** Resolves canonical Service Desk URL (desk.servicedunia.com in prod or /desk/* locally). */
export function buildDeskUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const origin = (process.env.NEXT_PUBLIC_DESK_ORIGIN || '').trim().replace(/\/+$/, '');
  return origin ? `${origin}${normalized}` : `/desk${normalized}`;
}
