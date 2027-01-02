import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  fetchPublicResource,
  getPublicCacheKeys,
  invalidatePublicCache,
  isNotFoundError,
} from '../lib/public-cache.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('fetchPublicResource preserves Last-Known-Good data on 5xx/network failure, recovers on 200, and evicts on 404', async () => {
  invalidatePublicCache();
  const key = '/public/categories';
  const url = 'http://localhost:5001/api/public/categories';

  const okRes = await fetchPublicResource(url, {
    cacheKey: key,
    fetcher: async () => new Response(JSON.stringify({ success: true, data: [{ slug: 'laptop-repair' }] }), { status: 200 }),
  });
  assert.equal(okRes.fromCache, false);
  assert.equal(okRes.payload.data[0].slug, 'laptop-repair');
  assert.ok(getPublicCacheKeys().includes(key));

  // Simulated 503 backend outage must serve LKG instead of empty [] or 404
  const outage503 = await fetchPublicResource(url, {
    cacheKey: key,
    fetcher: async () => new Response(JSON.stringify({ success: false, error: 'DB down' }), { status: 503 }),
  });
  assert.equal(outage503.fromCache, true);
  assert.equal(outage503.payload.data[0].slug, 'laptop-repair');

  // Simulated network timeout/rejection must also serve LKG
  const networkOutage = await fetchPublicResource(url, {
    cacheKey: key,
    fetcher: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  assert.equal(networkOutage.fromCache, true);
  assert.equal(networkOutage.payload.data[0].slug, 'laptop-repair');

  // Recovery on 200 refreshes LKG
  const recovered = await fetchPublicResource(url, {
    cacheKey: key,
    fetcher: async () => new Response(JSON.stringify({ success: true, data: [{ slug: 'macbook-repair' }] }), { status: 200 }),
  });
  assert.equal(recovered.fromCache, false);
  assert.equal(recovered.payload.data[0].slug, 'macbook-repair');

  // Genuine 404 (unpublished/archived) must evict LKG and throw isNotFoundError
  await assert.rejects(
    () =>
      fetchPublicResource(url, {
        cacheKey: key,
        fetcher: async () => new Response(JSON.stringify({ success: false, error: 'Not found' }), { status: 404 }),
      }),
    (err) => isNotFoundError(err),
  );
  assert.equal(getPublicCacheKeys().includes(key), false);
});

test('fetchPublicResource enforces LRU maxEntries bound and maxAgeMs expiry', async () => {
  invalidatePublicCache();
  await fetchPublicResource('http://localhost/1', {
    cacheKey: 'k1',
    maxEntries: 2,
    fetcher: async () => new Response(JSON.stringify({ success: true, v: 1 }), { status: 200 }),
  });
  await fetchPublicResource('http://localhost/2', {
    cacheKey: 'k2',
    maxEntries: 2,
    fetcher: async () => new Response(JSON.stringify({ success: true, v: 2 }), { status: 200 }),
  });
  await fetchPublicResource('http://localhost/3', {
    cacheKey: 'k3',
    maxEntries: 2,
    fetcher: async () => new Response(JSON.stringify({ success: true, v: 3 }), { status: 200 }),
  });
  assert.deepEqual(getPublicCacheKeys(), ['k2', 'k3']);

  // Expired LKG entry must not be served after maxAgeMs
  await new Promise((r) => setTimeout(r, 15));
  await assert.rejects(() =>
    fetchPublicResource('http://localhost/2', {
      cacheKey: 'k2',
      maxAgeMs: 5,
      fetcher: async () => new Response('fail', { status: 503 }),
    }),
  );
  assert.equal(getPublicCacheKeys().includes('k2'), false);
});

test('fetchPublicResource rejects non-JSON 200/404 HTML, malformed payloads, and timeouts without poisoning LKG', async () => {
  invalidatePublicCache();
  const key = '/public/categories/laptop-repair';
  const url = 'http://localhost:5001/api/public/categories/laptop-repair';

  await assert.rejects(
    () =>
      fetchPublicResource(url, {
        cacheKey: key,
        fetcher: async () =>
          new Response('<!DOCTYPE html><html><body>Maintenance</body></html>', {
            status: 200,
            headers: { 'content-type': 'text/html; charset=utf-8' },
          }),
      }),
    (err) => err.status === 502 && err.code === 'BAD_GATEWAY' && !isNotFoundError(err),
  );
  assert.equal(getPublicCacheKeys().includes(key), false);

  await assert.rejects(
    () =>
      fetchPublicResource(url, {
        cacheKey: key,
        fetcher: async () =>
          new Response('<html><body>404 Not Found</body></html>', {
            status: 404,
            headers: { 'content-type': 'text/html' },
          }),
      }),
    (err) => err.status === 502 && err.code === 'BAD_GATEWAY' && !isNotFoundError(err),
  );

  await assert.rejects(
    () =>
      fetchPublicResource(url, {
        cacheKey: key,
        fetcher: async () => {
          const timeoutErr = new DOMException('Timed out', 'TimeoutError');
          throw timeoutErr;
        },
      }),
    (err) => err.status === 504 && err.code === 'GATEWAY_TIMEOUT' && err.digest === 'SD_ERR:504:GATEWAY_TIMEOUT',
  );
});

test('public routes guard notFound() with isNotFoundError and /api/revalidate uses timingSafeEqual', () => {
  const revalidateRoute = readFrontend('app/api/revalidate/route.ts');
  assert.ok(revalidateRoute.includes('REVALIDATION_SECRET'));
  assert.ok(revalidateRoute.includes('timingSafeEqual'));
  assert.ok(revalidateRoute.includes('invalidatePublicCache'));
  assert.ok(revalidateRoute.includes('revalidateTag(tag, { expire: 0 })'));
  assert.ok(!revalidateRoute.includes("revalidateTag(tag, 'max')"));
  assert.ok(revalidateRoute.includes("revalidatePath('/sitemap.xml')"));

  const sitemapSrc = readFrontend('app/sitemap.ts');
  assert.ok(sitemapSrc.includes('fetchPublicResource'));
  assert.ok(sitemapSrc.includes('Promise.allSettled'));
  assert.ok(sitemapSrc.includes('c.updatedAt'));

  for (const rel of [
    'app/services/[category]/page.tsx',
    'app/services/[category]/[slug]/page.tsx',
    'app/brands/[slug]/page.tsx',
    'app/locations/[slug]/page.tsx',
    'app/blog/[slug]/page.tsx',
  ]) {
    const src = readFrontend(rel);
    assert.ok(src.includes("export const dynamic = 'force-dynamic'"), `${rel} must use force-dynamic to prevent Next.js ISR error-boundary bypass`);
    assert.ok(src.includes('isNotFoundError'), `${rel} must distinguish 404 from transient backend errors`);
    assert.ok(!src.includes('searchParams'), `${rel} route must not access searchParams on server`);
    const metaSection = src.slice(src.indexOf('export async function generateMetadata'), src.indexOf('export async function generateStaticParams'));
    assert.ok(
      metaSection.includes('if (isNotFoundError(err))') && !/if \(!isNotFoundError[\s\S]*noIndex:\s*true/.test(metaSection),
      `${rel} generateMetadata must only set noIndex: true on 404/unpublished, never on transient 5xx failures`,
    );
  }

  assert.ok(
    sitemapSrc.includes('lastKnownSnapshot') && sitemapSrc.includes('SERVICE_UNAVAILABLE'),
    'sitemap.ts must preserve per-section LKG fallback and throw 503 on cold outage instead of serving a truncated 200 sitemap',
  );
});
