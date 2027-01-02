import { NextResponse, type NextRequest } from 'next/server';

const DESK_HOSTS = new Set(['desk.servicedunia.com', 'desk.localhost']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);
const BLOCKED_ON_DESK_PREFIXES = ['/admin', '/services', '/about', '/contact', '/blog', '/jobsheet', '/quote'];

function getHostname(request: NextRequest): string {
  const raw = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  return raw.split(',')[0].trim().split(':')[0].toLowerCase();
}

function isDeskHost(hostname: string): boolean {
  return Boolean(hostname) && (DESK_HOSTS.has(hostname) || hostname.startsWith('desk.'));
}

function isNoIndexHost(hostname: string): boolean {
  return Boolean(hostname) && (isDeskHost(hostname) || hostname.endsWith('.vercel.app'));
}

function finalizeResponse(response: NextResponse, noIndex: boolean): NextResponse {
  if (noIndex) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}

function resolveSafeDeskOrigin(): string | null {
  const raw = (process.env.NEXT_PUBLIC_DESK_ORIGIN || '').trim().replace(/\/+$/, '');
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const isSafeProtocol =
      parsed.protocol === 'https:' || (parsed.protocol === 'http:' && LOCAL_HOSTS.has(parsed.hostname));
    return isSafeProtocol ? parsed.origin : null;
  } catch {
    return null;
  }
}

/**
 * Host-based routing for Service Desk:
 * - Serves /desk/* directly on primary and local hosts when NEXT_PUBLIC_DESK_ORIGIN is unset.
 * - Redirects non-local /desk/* requests to NEXT_PUBLIC_DESK_ORIGIN when explicitly configured.
 * - Isolates dedicated desk.* hosts from public/CMS routes.
 * - Applies X-Robots-Tag noindex protection to /desk/*, desk hosts, and Vercel aliases.
 */
export function proxy(request: NextRequest) {
  const hostname = getHostname(request);
  const { pathname } = request.nextUrl;
  const isDeskPath = pathname === '/desk' || pathname.startsWith('/desk/');
  const noIndex = isNoIndexHost(hostname) || isDeskPath;

  if (!isDeskHost(hostname)) {
    if (!LOCAL_HOSTS.has(hostname) && isDeskPath) {
      const deskOrigin = resolveSafeDeskOrigin();
      if (deskOrigin) {
        const subPath = pathname === '/desk' ? '/' : pathname.slice(5);
        return finalizeResponse(NextResponse.redirect(new URL(`${subPath}${request.nextUrl.search}`, deskOrigin)), noIndex);
      }
    }
    return finalizeResponse(NextResponse.next(), noIndex);
  }

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico' ||
    pathname === '/icon.png' ||
    pathname === '/logo.png' ||
    pathname === '/logo.webp' ||
    pathname === '/robots.txt'
  ) {
    return finalizeResponse(NextResponse.next(), noIndex);
  }

  if (BLOCKED_ON_DESK_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    const target = request.nextUrl.clone();
    target.pathname = '/';
    return finalizeResponse(NextResponse.redirect(target), noIndex);
  }

  if (pathname === '/desk' || pathname.startsWith('/desk/')) {
    return finalizeResponse(NextResponse.next(), noIndex);
  }

  const rewritten = request.nextUrl.clone();
  rewritten.pathname = pathname === '/' ? '/desk/job-sheets' : `/desk${pathname}`;
  return finalizeResponse(NextResponse.rewrite(rewritten), noIndex);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
