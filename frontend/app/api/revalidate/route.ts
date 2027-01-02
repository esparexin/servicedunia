import crypto from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { invalidatePublicCache, PUBLIC_CATALOG_TAG } from '@/lib/public-cache';

function extractSecret(request: NextRequest): string {
  const headerSecret = request.headers.get('x-revalidate-secret')?.trim();
  if (headerSecret) return headerSecret;
  const auth = request.headers.get('authorization')?.trim() || '';
  return auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
}

function secretsMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const providedDigest = crypto.createHash('sha256').update(provided).digest();
  const expectedDigest = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export async function POST(request: NextRequest) {
  const expectedSecret = (process.env.REVALIDATION_SECRET || '').trim();
  if (!expectedSecret) {
    return NextResponse.json({ success: false, error: 'Revalidation is not configured' }, { status: 503 });
  }

  if (!secretsMatch(extractSecret(request), expectedSecret)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    storefront?: boolean;
    paths?: unknown;
    tags?: unknown;
    cacheKeys?: unknown;
  };

  if (body.storefront === true) {
    const paths = ['/quote', '/quote/category/[slug]', '/quote/[slug]'];
    for (const path of paths) revalidatePath(path, 'page');
    return NextResponse.json({ success: true, revalidated: true, paths });
  }

  const cacheKeys = Array.isArray(body.cacheKeys)
    ? body.cacheKeys.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : undefined;
  invalidatePublicCache(cacheKeys);

  const tags = Array.isArray(body.tags)
    ? body.tags.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  for (const tag of new Set([PUBLIC_CATALOG_TAG, ...tags])) {
    revalidateTag(tag, { expire: 0 });
  }

  revalidatePath('/sitemap.xml');
  revalidatePath('/', 'layout');

  const paths = Array.isArray(body.paths)
    ? body.paths.filter((item): item is string => typeof item === 'string' && item.startsWith('/'))
    : [];
  for (const path of new Set(paths)) {
    revalidatePath(path);
  }

  return NextResponse.json({
    success: true,
    revalidated: true,
    paths: ['/', '/sitemap.xml', ...paths],
  });
}
