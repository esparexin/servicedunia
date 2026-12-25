import { NextResponse, type NextRequest } from 'next/server';

const DESK_HOSTS = new Set(['desk.servicedunia.com', 'desk.localhost']);
const BLOCKED_ON_DESK_PREFIXES = ['/admin', '/services', '/about', '/contact', '/blog', '/jobsheet'];

function isDeskHost(hostHeader: string | null): boolean {
  if (!hostHeader) return false;
  const hostname = hostHeader.split(':')[0].toLowerCase();
  return DESK_HOSTS.has(hostname) || hostname.startsWith('desk.');
}

/**
 * Host-based routing for desk.servicedunia.com so Service Desk stays isolated
 * from public marketing routes and CMS /admin routes.
 */
export function proxy(request: NextRequest) {
  if (!isDeskHost(request.headers.get('host'))) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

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
