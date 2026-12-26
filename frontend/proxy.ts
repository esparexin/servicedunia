import { NextResponse, type NextRequest } from 'next/server';

const DESK_HOSTS = new Set(['desk.servicedunia.com', 'desk.localhost']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);
const BLOCKED_ON_DESK_PREFIXES = ['/admin', '/services', '/about', '/contact', '/blog', '/jobsheet'];

function getHostname(hostHeader: string | null): string {
  return (hostHeader || '').split(':')[0].toLowerCase();
}

function isDeskHost(hostHeader: string | null): boolean {
  const hostname = getHostname(hostHeader);
  return Boolean(hostname) && (DESK_HOSTS.has(hostname) || hostname.startsWith('desk.'));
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
 * Host-based routing isolating desk.servicedunia.com from public/CMS routes,
 * while preventing direct /desk/* access on non-localhost public domains.
 */
export function proxy(request: NextRequest) {
  const hostHeader = request.headers.get('host');
  const hostname = getHostname(hostHeader);
  const { pathname } = request.nextUrl;

  if (!isDeskHost(hostHeader)) {
    if (!LOCAL_HOSTS.has(hostname) && (pathname === '/desk' || pathname.startsWith('/desk/'))) {
      const deskOrigin = resolveSafeDeskOrigin();
      if (deskOrigin) {
        const subPath = pathname === '/desk' ? '/' : pathname.slice(5);
        return NextResponse.redirect(new URL(`${subPath}${request.nextUrl.search}`, deskOrigin));
      }
      const target = request.nextUrl.clone();
      target.pathname = '/';
      return NextResponse.redirect(target);
    }
    return NextResponse.next();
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
    return NextResponse.next();
  }

  if (BLOCKED_ON_DESK_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    const target = request.nextUrl.clone();
    target.pathname = '/';
    return NextResponse.redirect(target);
  }

  if (pathname === '/desk' || pathname.startsWith('/desk/')) {
    return NextResponse.next();
  }

  const rewritten = request.nextUrl.clone();
  rewritten.pathname = pathname === '/' ? '/desk/job-sheets' : `/desk${pathname}`;
  return NextResponse.rewrite(rewritten);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
