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

test('public routes guard notFound() with isNotFoundError and /api/revalidate uses timingSafeEqual', () => {
  const revalidateRoute = readFrontend('app/api/revalidate/route.ts');
  assert.ok(revalidateRoute.includes('REVALIDATION_SECRET'));
  assert.ok(revalidateRoute.includes('timingSafeEqual'));
  assert.ok(revalidateRoute.includes('invalidatePublicCache'));
  assert.ok(revalidateRoute.includes('revalidateTag'));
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
    assert.ok(src.includes('export const revalidate = 300'), `${rel} must define revalidate = 300`);
    assert.ok(src.includes('isNotFoundError'), `${rel} must distinguish 404 from transient backend errors`);
    assert.ok(!src.includes('searchParams'), `${rel} ISR route must not access searchParams (causes DYNAMIC_SERVER_USAGE 500)`);
  }
});
