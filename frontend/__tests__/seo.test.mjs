import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BUSINESS_SETTINGS, SEO_LIMITS, composePageTitle, resolveBusinessSettings, resolveCanonicalUrl, stripBrandSuffix } from '@servicedunia/contracts';
import { buildBrandSeoMetadata, getBrandOfficialSupport } from '../lib/brandMetadata.ts';
import { ABOUT_FAQS } from '../lib/publicFaqs.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('duplicate static sitemap/robots files and next-sitemap config are removed', () => {
  const removed = [
    'next-sitemap.config.js',
    'public/robots.txt',
    'public/sitemap.xml',
    'public/sitemap-0.xml',
  ];
  for (const rel of removed) {
    assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, rel)), `Stale duplicate SEO artifact still present: ${rel}`);
  }
});

test('canonical sitemap.ts and robots.ts use public endpoints, include /about, and disallow /admin', () => {
  const sitemapSrc = readFrontend('app/sitemap.ts');
  assert.ok(sitemapSrc.includes('API_ENDPOINTS.PUBLIC.CATEGORIES'));
  assert.ok(sitemapSrc.includes('API_ENDPOINTS.PUBLIC.SERVICES'));
  assert.ok(sitemapSrc.includes('API_ENDPOINTS.PUBLIC.BLOGS'));
  assert.ok(sitemapSrc.includes('API_ENDPOINTS.PUBLIC.BRANDS'));
  assert.ok(sitemapSrc.includes('API_ENDPOINTS.PUBLIC.SETTINGS_LOGO'));
  assert.ok(sitemapSrc.includes('/brands/'));
  assert.ok(sitemapSrc.includes('/locations/'));
  assert.ok(sitemapSrc.includes('/about'));
  assert.ok(!sitemapSrc.includes('includeArchived=true'), 'Sitemap must include PUBLISHED content only');
  assert.ok(sitemapSrc.includes('CONTENT_STATUS.PUBLISHED'));
  assert.ok(sitemapSrc.includes('isPublishedItem(s.category)'));

  const brandPageSrc = readFrontend('app/brands/[slug]/page.tsx');
  assert.ok(brandPageSrc.includes('CONTENT_STATUS.PUBLISHED') && brandPageSrc.includes('noIndex: true'));
  const locationPageSrc = readFrontend('app/locations/[slug]/page.tsx');
  assert.ok(locationPageSrc.includes('CONTENT_STATUS.PUBLISHED') && locationPageSrc.includes('noIndex: true'));

  const robotsSrc = readFrontend('app/robots.ts');
  assert.ok(robotsSrc.includes("disallow: ['/admin/', '/desk/', '/api/', '/jobsheet/', '/quote/basket', '/quote/history']"));
  assert.ok(robotsSrc.includes('sitemap.xml'));

  const nextConfig = readFrontend('next.config.ts');
  assert.ok(nextConfig.includes('X-Robots-Tag'));
  assert.ok(nextConfig.includes('/admin/:path*'));
  assert.ok(nextConfig.includes('/desk/:path*'));
  assert.ok(nextConfig.includes('no-store'));
});

test('centralized seo.ts provides Organization, WebSite, LocalBusiness, Service, BlogPosting, BreadcrumbList, and accurate FAQPage builders', () => {
  const seoSrc = readFrontend('lib/seo.ts');
  assert.ok(seoSrc.includes('buildPageMetadata'));
  assert.ok(seoSrc.includes('buildOrganizationJsonLd'));
  assert.ok(seoSrc.includes('buildWebSiteJsonLd'));
  assert.ok(seoSrc.includes('buildLocalBusinessJsonLd'));
  assert.ok(seoSrc.includes('buildServiceJsonLd'));
  assert.ok(seoSrc.includes('buildArticleJsonLd'));
  assert.ok(seoSrc.includes('BlogPosting'));
  assert.ok(seoSrc.includes('buildBreadcrumbJsonLd'));
  assert.ok(seoSrc.includes('buildFaqJsonLd'));
  assert.ok(seoSrc.includes('buildCollectionJsonLd'));
  assert.ok(seoSrc.includes("ogType?: 'website' | 'article'"));
  assert.ok(seoSrc.includes('resolveBrandAssets'), 'SEO builders should consume centralized BRAND_ASSETS');
  assert.ok(seoSrc.includes('hasMap'), 'LocalBusiness JSON-LD should include centralized hasMap link');
  assert.ok(seoSrc.includes('blog.tags'), 'Article JSON-LD should include centralized blog tags as keywords');
  assert.ok(!seoSrc.includes('AggregateRating'), 'Do not inject synthetic review/rating structured data');
  assert.ok(seoSrc.includes('resolveCanonicalUrl'), 'Metadata canonical override must use centralized resolveCanonicalUrl');
  assert.equal(BUSINESS_SETTINGS.domain, 'https://www.servicedunia.com');
  assert.equal(
    resolveCanonicalUrl('/services/laptop-repair', 'https://servicedunia.com/services/laptop-repair'),
    'https://www.servicedunia.com/services/laptop-repair',
  );
  assert.equal(
    resolveCanonicalUrl('/services/laptop-repair', 'https://servicedunia.vercel.app/services/laptop-repair'),
    'https://www.servicedunia.com/services/laptop-repair',
  );

  const proxySrc = readFrontend('proxy.ts');
  assert.ok(proxySrc.includes('.vercel.app'), 'Proxy must detect Vercel deployment aliases');
  assert.ok(proxySrc.includes('X-Robots-Tag') && proxySrc.includes('noindex, nofollow'));
  assert.ok(readFrontend('app/robots.ts').includes('BUSINESS_SETTINGS.domain'));
  assert.ok(readFrontend('app/sitemap.ts').includes('BUSINESS_SETTINGS.domain'));
  assert.ok(readFrontend('app/layout.tsx').includes('BUSINESS_SETTINGS.domain'));

  const categoryPageSrc = readFrontend('app/services/[category]/page.tsx');
  assert.ok(categoryPageSrc.includes('FaqSection'), 'CategoryPage must render visible FAQ content corresponding to FAQPage JSON-LD');
  assert.ok(categoryPageSrc.includes('path: `/services/${category}`'), 'Category metadata canonical must ignore ?brand= filter params');
  assert.ok(seoSrc.includes('matchRelatedGuides'), 'Contextual repair guide matcher must exist in seo.ts');
  const detailViewSrc = readFrontend('components/public/ServiceDetailView.tsx');
  assert.ok(detailViewSrc.includes('relatedGuides'), 'ServiceDetailView must render contextual guides instead of generic /blog link');
  assert.ok(seoSrc.includes('mentions') && seoSrc.includes('Organization'), 'Article JSON-LD must support Organization author fallback and Brand mentions');
  assert.ok(readFrontend('app/blog/[slug]/page.tsx').includes('GuideContentRenderer'), 'BlogPostPage must render structured GuideContentRenderer');
  assert.ok(readFrontend('components/admin/BlogFormSidebar.tsx').includes('imageAlt'), 'BlogFormSidebar must expose accessible imageAlt field');

  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/icon.png')), 'Favicon app/icon.png must exist');
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/apple-icon.png')), 'Apple touch icon app/apple-icon.png must exist');
  assert.ok(readFrontend('app/layout.tsx').includes('fallbackFavicon'), 'RootLayout must use fallbackFavicon when no DB custom favicon is set');
  assert.ok(readFrontend('components/Header.tsx').includes('biz.address.city'), 'Header logo alt text must include business city for SEO');

  for (const rel of ['app/layout.tsx', 'app/page.tsx', 'app/about/page.tsx', 'app/services/page.tsx']) {
    const src = readFrontend(rel);
    assert.ok(!/chip[- ]level|\bBGA\b/i.test(src), `${rel} must not contain unverified chip-level/BGA claims`);
  }

  for (const pageRel of [
    'app/page.tsx',
    'app/about/page.tsx',
    'app/contact/page.tsx',
    'app/services/page.tsx',
    'app/services/[category]/page.tsx',
    'app/services/[category]/[slug]/page.tsx',
    'app/locations/[slug]/page.tsx',
    'app/brands/[slug]/page.tsx',
    'app/blog/page.tsx',
    'app/blog/[slug]/page.tsx',
  ]) {
    const src = readFrontend(pageRel);
    assert.ok(src.includes('ogImage'), `${pageRel} must pass page-specific ogImage metadata`);
  }
});

test('brand metadata, independent repair clarity, and expanded FAQs preserve SEO limits and honesty', () => {
  const brandSlugs = ['apple', 'dell', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'seagate', 'western-digital-wd', 'canon', 'epson', 'brother'];
  const seenTitles = new Set();
  const seenDescriptions = new Set();

  for (const slug of brandSlugs) {
    const brand = { _id: slug, name: slug.toUpperCase(), slug, deviceTypes: ['LAPTOP'], modelFamilies: [] };
    const seo = buildBrandSeoMetadata(brand);
    const renderedTitle = `${seo.title} | ${BUSINESS_SETTINGS.brandName}`;
    assert.ok(!seo.title.includes(BUSINESS_SETTINGS.brandName), `Brand title for ${slug} must not duplicate RootLayout template suffix`);
    assert.ok(renderedTitle.length <= SEO_LIMITS.TITLE_MAX, `Rendered title exceeds ${SEO_LIMITS.TITLE_MAX} for ${slug}: ${renderedTitle}`);
    assert.ok(seo.description.length <= SEO_LIMITS.DESCRIPTION_MAX, `Description exceeds ${SEO_LIMITS.DESCRIPTION_MAX} for ${slug}`);
    assert.ok(!seenTitles.has(seo.title), `Duplicate brand title for ${slug}`);
    assert.ok(!seenDescriptions.has(seo.description), `Duplicate brand description for ${slug}`);
    seenTitles.add(seo.title);
    seenDescriptions.add(seo.description);

    const support = getBrandOfficialSupport(brand);
    assert.ok(support.officialSupportUrl?.startsWith('https://'), `Missing official locator URL for ${slug}`);
  }

  assert.equal(buildBrandSeoMetadata({ _id: 'a', name: 'Apple', slug: 'apple', deviceTypes: ['MACBOOK'] }).title,
    'Apple MacBook Repair & Service in Macherla');

  const brandGuidance = readFrontend('components/public/BrandRepairGuidanceSection.tsx');
  assert.ok(brandGuidance.includes('independent repair centre'));
  assert.ok(brandGuidance.includes('not an authorised'));

  const independentSec = readFrontend('components/public/IndependentRepairSection.tsx');
  assert.ok(independentSec.includes('not an authorised service centre'));

  const aboutSrc = readFrontend('app/about/page.tsx');
  assert.ok(aboutSrc.includes('ABOUT_FAQS') && aboutSrc.includes('buildFaqJsonLd(ABOUT_FAQS)'));
  assert.ok(ABOUT_FAQS.length >= 10);
  const questions = ABOUT_FAQS.map((f) => f.question.toLowerCase());
  assert.ok(questions.some((q) => q.includes('authorised service centre')));
  assert.ok(questions.some((q) => q.includes('macbook in macherla')));
  assert.ok(questions.some((q) => q.includes('motherboard be repaired')));
  assert.ok(questions.some((q) => q.includes('hdd or ssd')));
  assert.ok(questions.some((q) => q.includes('manufacturer warranty')));
});

test('composePageTitle strips duplicate brand suffixes, seo.ts omits meta-keywords, and pages avoid duplicate LocalBusiness JSON-LD', () => {
  assert.ok(readFrontend('app/layout.tsx').includes('buildLocalBusinessJsonLd'));
  for (const rel of ['app/about/page.tsx', 'app/contact/page.tsx', 'app/brands/[slug]/page.tsx', 'app/locations/[slug]/page.tsx']) {
    assert.ok(!readFrontend(rel).includes('buildLocalBusinessJsonLd'), `${rel} must not duplicate root LocalBusiness JSON-LD`);
  }
  const seoSrc = readFrontend('lib/seo.ts');
  assert.ok(seoSrc.includes('composePageTitle'));
  assert.ok(!seoSrc.includes('keywords?: string[]') && !seoSrc.includes('keywords: input.keywords'));
  assert.ok(!readFrontend('app/layout.tsx').includes('keywords: ['));
  assert.ok(!readFrontend('app/blog/[slug]/page.tsx').includes('keywords:'));
  assert.equal(stripBrandSuffix('Laptop Repair in Macherla | ServiceDunia | ServiceDunia'), 'Laptop Repair in Macherla');
  const svcTitle = composePageTitle('Laptop Screen Replacement & Display Repair in Macherla | ServiceDunia');
  assert.ok(!svcTitle.pageTitle.includes('ServiceDunia'));
  assert.ok(svcTitle.fullTitle.length <= SEO_LIMITS.TITLE_MAX);
  const homeTitle = composePageTitle('ServiceDunia | Independent Laptop, MacBook & PC Repair in Macherla', { isHome: true });
  assert.equal(homeTitle.pageTitle, 'ServiceDunia | Independent Laptop, MacBook & PC Repair in Macherla');
  const resolved = resolveBusinessSettings({
    googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346',
  });
  assert.equal(resolved.geo.latitude, 16.470461);
  assert.equal(resolved.geo.longitude, 79.4328846);
  assert.ok(resolved.googleMapsUrl.includes('destination_place_id=ChIJ2SxLO_swrI8RKu_D0DxabMU'));
});

test('SmartQuote SEO preserves 404 vs 5xx distinction, noIndex missing pages, and paginates >100 sitemap products', () => {
  const quoteSlugPage = readFrontend('app/quote/[slug]/page.tsx');
  const quoteServer = readFrontend('lib/quote-server.ts');
  assert.ok(quoteServer.includes('isNotFoundError(err)'), 'Quote product server loader must distinguish 404 from 5xx errors');
  assert.ok(quoteSlugPage.includes('getQuoteProductPageData'), 'Quote product page must reuse cached getQuoteProductPageData');
  assert.ok(quoteSlugPage.includes('if (pageData.missing) notFound()'), 'Quote product page must call notFound() only when missing');
  assert.ok(quoteSlugPage.includes('noIndex: missing'), 'Quote product metadata must set noIndex when product is missing');
  assert.ok(quoteSlugPage.includes("export const dynamic = 'force-dynamic'"), 'Quote product page must declare force-dynamic');
  assert.ok(readFrontend('app/quote/page.tsx').includes('fetchQuoteStorefrontInitialData'), 'Quote storefront page must SSR initial catalogue data');

  const sitemapSrc = readFrontend('app/sitemap.ts');
  assert.ok(sitemapSrc.includes('fetchAllSitemapQuoteProducts'), 'Sitemap must paginate published quote products beyond 100 items');
  assert.ok(sitemapSrc.includes('offset += batch.length') && sitemapSrc.includes('items.length >= total'));
});
