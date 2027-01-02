import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const readFrontend = (relPath) => fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');

test('buildQuoteProductJsonLd emits non-commercial Product schema without fabricated offers or ratings', () => {
  const seoSrc = readFrontend('lib/seo.ts');
  const fnStart = seoSrc.indexOf('export function buildQuoteProductJsonLd');
  assert.ok(fnStart >= 0, 'buildQuoteProductJsonLd must exist in lib/seo.ts');
  const fnBody = seoSrc.slice(fnStart, seoSrc.indexOf('export { matchRelatedGuides }'));

  assert.ok(fnBody.includes("'@type': 'Product'"));
  assert.ok(fnBody.includes('resolveCanonicalUrl(`/quote/${product.slug}`)'));
  assert.ok(fnBody.includes("'@type': 'Brand'"));
  for (const forbidden of ['offers', 'priceCurrency', 'availability', 'AggregateRating', 'aggregateRating', 'review']) {
    assert.ok(!fnBody.includes(forbidden), `buildQuoteProductJsonLd must not fabricate ${forbidden}`);
  }
});

test('SmartQuote SSR pages, hooks, and sitemap use React.cache, prevent duplicate fetches, and avoid fake lastModified', () => {
  const quoteServer = readFrontend('lib/quote-server.ts');
  assert.ok(quoteServer.includes('cache(') && quoteServer.includes('fetchPublicResource'));

  const quotePage = readFrontend('app/quote/page.tsx');
  assert.ok(quotePage.includes("export const dynamic = 'force-dynamic'"));
  assert.ok(quotePage.includes('fetchQuoteStorefrontInitialData'));
  assert.ok(quotePage.includes('initialData={initialData}'));
  assert.ok(quotePage.includes('QuoteStorefrontServer') && quotePage.includes('export default function QuotePage'));

  const quoteSlugPage = readFrontend('app/quote/[slug]/page.tsx');
  assert.ok(quoteSlugPage.includes("export const dynamic = 'force-dynamic'"));
  assert.ok(quoteSlugPage.includes('buildQuoteProductJsonLd'));
  assert.ok(quoteSlugPage.includes('buildBreadcrumbJsonLd'));
  assert.ok(quoteSlugPage.includes('initialData={pageData}'));

  const catHook = readFrontend('hooks/useQuoteCatalogue.ts');
  assert.ok(catHook.includes('metaCycleRef') && catHook.includes('dataCycleRef'));

  const detailView = readFrontend('components/quote/QuoteProductDetailView.tsx');
  assert.ok(detailView.includes('hasInitial') && detailView.includes('if (hasInitial) return undefined'));

  const sitemapSrc = readFrontend('app/sitemap.ts');
  assert.ok(sitemapSrc.includes('p.updatedAt ? { lastModified: new Date(p.updatedAt) } : {}'));
});

test('Phase 4 indexable /quote/category/[slug] pages, CollectionPage JSON-LD, sitemap, and duplicate filter noIndex are wired', () => {
  const catPage = readFrontend('app/quote/category/[slug]/page.tsx');
  assert.ok(catPage.includes("export const dynamic = 'force-dynamic'"));
  assert.ok(catPage.includes('getQuoteCategoryPageData'));
  assert.ok(catPage.includes('buildCollectionJsonLd') && catPage.includes('buildBreadcrumbJsonLd'));
  assert.ok(catPage.includes('notFound()'));

  const catView = readFrontend('components/quote/QuoteCategoryLandingView.tsx');
  assert.ok(catView.includes('/quote/category/${child.slug}') && catView.includes('/quote?category=${category.slug}'));

  const quotePage = readFrontend('app/quote/page.tsx');
  assert.ok(quotePage.includes('generateMetadata') && quotePage.includes('noIndex: hasFilters'));

  const sitemapSrc = readFrontend('app/sitemap.ts');
  assert.ok(sitemapSrc.includes('API_ENDPOINTS.PUBLIC.QUOTE_CATEGORIES') && sitemapSrc.includes('/quote/category/${c.slug}'));
});
