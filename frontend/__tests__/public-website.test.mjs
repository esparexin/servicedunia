import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { NAVIGATION_CONFIG } from '@servicedunia/contracts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('Header and footer navigation hide Blog menu while preserving /blog routes and SEO sitemap', () => {
  const header = readFrontend('components/Header.tsx');
  assert.ok(header.includes('NAVIGATION_CONFIG.mainNav'), 'Header must consume centralized NAVIGATION_CONFIG.mainNav');
  assert.ok(header.includes('ml-auto'), 'Header must align navigation and CTA cleanly to the right with flexible whitespace');
  assert.deepEqual(
    NAVIGATION_CONFIG.mainNav.map((item) => ({ label: item.label, href: item.href })),
    [
      { label: 'Home', href: '/' },
      { label: 'Services', href: '/services' },
      { label: 'Get Quote', href: '/quote' },
      { label: 'About Us', href: '/about' },
      { label: 'Contact Us', href: '/contact' },
    ],
  );
  assert.deepEqual(
    NAVIGATION_CONFIG.quoteNav.map((item) => ({ label: item.label, href: item.href })),
    [
      { label: 'Catalogue', href: '/quote' },
      { label: 'Products', href: '/quote?view=all' },
      { label: 'Quotation History', href: '/quote/history' },
    ],
  );
  assert.ok(!NAVIGATION_CONFIG.footerCompany.some((item) => item.href === '/blog'), 'Footer company menu must hide /blog');
  assert.ok(
    !NAVIGATION_CONFIG.footerServices.some((item) => item.href.includes('printer') || item.href.includes('annual-maintenance')),
    'Footer service links must not expose unapproved categories or broken slugs',
  );
  assert.ok(!header.includes('/book'), 'Header must not expose retired booking link');
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/blog/page.tsx')), 'Direct /blog route must remain preserved');
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/blog/[slug]/page.tsx')), 'Direct /blog/[slug] route must remain preserved');
  assert.ok(readFrontend('app/sitemap.ts').includes('/blog'), 'Sitemap must keep /blog URLs for SEO');
});

test('Public About Us and Contact Us routes exist without customer login/booking routes', () => {
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/about/page.tsx')));
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/contact/page.tsx')));
  assert.ok(readFrontend('app/about/page.tsx').includes('buildFaqJsonLd'));
  assert.ok(readFrontend('app/contact/page.tsx').includes("type: 'ContactPage'"));
  assert.ok(!readFrontend('app/contact/page.tsx').includes('FaqSection'));
  assert.ok(readFrontend('components/public/AboutView.tsx').includes('ServiceProcessTimeline'));
  const contactView = readFrontend('components/public/ContactView.tsx');
  assert.ok(contactView.includes('Visit Our Service Center'));
  assert.ok(contactView.includes('MapEmbedFrame'));
  assert.ok(contactView.includes('biz.whatsappDisplay') && contactView.includes('biz.phoneHref'));
  assert.ok(contactView.includes('hidden sm:block'), 'Inline WhatsApp CTA must hide on mobile where global FAB exists');
  assert.ok(!contactView.includes('Free initial diagnosis'), 'ContactView must omit promotional diagnosis text');
  assert.ok(!contactView.includes('FaqSection') && !/Workshop|WhatsApp Desk/i.test(contactView));
  const mapFrame = readFrontend('components/public/MapEmbedFrame.tsx');
  assert.ok(mapFrame.includes('isTrustedGoogleMapsEmbedUrl') && mapFrame.includes('Open location in Google Maps'));
  assert.ok(readFrontend('components/public/LocationDetailView.tsx').includes('CategoryCardGrid'));
  assert.ok(readFrontend('components/public/BrandDetailView.tsx').includes('ServiceProcessTimeline'));
  assert.ok(readFrontend('components/public/BrandDetailView.tsx').includes('BrandModelsSection'));
  assert.ok(readFrontend('app/brands/[slug]/page.tsx').includes('getPublicModels'));
  assert.ok(readFrontend('components/public/BrandModelsSection.tsx').includes('UPGRADE_COMPATIBILITY_LABELS'));
  assert.ok(contactView.includes('PHONE_CALL_CLICK'));
  assert.ok(contactView.includes('GOOGLE_MAPS_CLICK'));
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'app/book/page.tsx')));
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'app/login/page.tsx')));
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'app/register/page.tsx')));

  const nextConfig = readFrontend('next.config.ts');
  assert.ok(nextConfig.includes("source: '/book'"));
  assert.ok(nextConfig.includes("destination: '/contact'"));
});

test('Footer renders a clean three-column link layout in mobile view', () => {
  const footer = readFrontend('components/Footer.tsx');
  assert.ok(footer.includes('grid-cols-3'), 'Footer must use a 3-column grid on mobile');
  assert.ok(footer.includes('NAVIGATION_CONFIG.footerServices'));
  assert.ok(footer.includes('NAVIGATION_CONFIG.footerCompany'));
});

test('Public pages use centralized CSS design tokens and omit redundant StatusBadge pills', () => {
  const hero = readFrontend('components/public/HeroBanner.tsx');
  const why = readFrontend('components/public/WhyChooseUs.tsx');
  const archive = readFrontend('components/public/BlogArchiveView.tsx');

  assert.ok(hero.includes('var(--brand-primary)'));
  assert.ok(why.includes('var(--brand-border)'));
  assert.ok(why.includes('grid-cols-2'), 'WhyChooseUs must use a 2-column grid on mobile');
  assert.ok(!archive.includes('StatusBadge'), 'Public blog archive should use clean plain text instead of pill badges');

  const homePage = readFrontend('app/page.tsx');
  const categoryGrid = readFrontend('components/public/CategoryCardGrid.tsx');
  assert.ok(homePage.includes('CategoryCardGrid') && !homePage.includes('ServiceCardGrid'));
  assert.ok(categoryGrid.includes('grid-cols-2 lg:grid-cols-4'), 'Category grid must show 2x2 cards on mobile and 4 columns on desktop');
});

test('LaptopCatalogueView and ServiceDetailView support mobile-first service and brand journeys', () => {
  const catView = readFrontend('components/public/LaptopCatalogueView.tsx');
  const detailView = readFrontend('components/public/ServiceDetailView.tsx');
  const specsView = readFrontend('components/public/ServiceSpecsSection.tsx');
  const catalogueLib = readFrontend('lib/laptopCatalogue.ts');

  assert.ok(catView.includes('Common Laptop Repairs'));
  assert.ok(catView.includes('View all laptop repairs'));
  assert.ok(catView.includes('full-laptop-catalogue'));
  assert.ok(catView.includes('Browse by Brand'));
  assert.ok(catView.includes('/services/laptop-repair?brand='));
  assert.ok(catView.includes('min-h-[44px]') && catView.includes('grid-cols-1'));
  assert.ok(catalogueLib.includes("id: 'gaming'"), 'Gaming & Workstation Laptops group must reuse overlapping laptop services');
  assert.ok(catalogueLib.includes("b.slug !== 'apple'"), 'Laptop brand browser must keep Apple under MacBook Repair');

  const divisionView = readFrontend('components/public/DivisionCatalogueView.tsx');
  const categoryPage = readFrontend('app/services/[category]/page.tsx');
  assert.ok(divisionView.includes('ServiceGroupDirectory'), 'DivisionCatalogueView must reuse ServiceGroupDirectory');
  assert.ok(categoryPage.includes('DivisionCatalogueView'), 'CategoryPage must render DivisionCatalogueView for MacBook, Desktop, and Data Recovery');

  assert.ok(detailView.includes('Talk to a Technician'));
  assert.ok(!detailView.includes('PHONE_CALL_CLICK'), 'Public service detail must omit phone call CTAs');
  assert.ok(detailView.includes('ServiceProcessTimeline'));
  assert.ok(!detailView.includes('/logo.png'), 'ServiceDetailView must not use logo.png as a service photograph');

  const ctaBanner = readFrontend('components/public/DiagnosisCtaBanner.tsx');
  const floatingWa = readFrontend('components/WhatsAppButton.tsx');
  assert.ok(ctaBanner.includes('sd-desktop-cta') && ctaBanner.includes('hidden sm:block'), 'DiagnosisCtaBanner must hide on mobile');
  assert.ok(ctaBanner.includes('Talk to a Technician') && !ctaBanner.includes('Quick response') && !ctaBanner.includes('PHONE_CALL_CLICK'));
  assert.ok(floatingWa.includes('Talk to a Technician'));
  assert.ok(ctaBanner.includes('biz.whatsappUrl') && floatingWa.includes('biz.whatsappUrl'), 'Desktop and mobile WhatsApp CTAs must share centralized biz.whatsappUrl');
  assert.ok(readFrontend('components/public/HeroBanner.tsx').includes('Talk to a Technician'));
  assert.ok(readFrontend('app/globals.css').includes('#008cbb') && readFrontend('app/globals.css').includes('#27bb36'));
  assert.ok(!readFrontend('components/Header.tsx').includes('PHONE_CALL_CLICK'), 'Header must not expose phone call CTA');
  assert.ok(!readFrontend('components/public/HeroBanner.tsx').includes('PHONE_CALL_CLICK'), 'HeroBanner must not expose phone call CTA');
  assert.ok(specsView.includes('Common Symptoms Covered'));
  assert.ok(specsView.includes('Possible Causes'));
  assert.ok(specsView.includes('Technician Diagnosis &amp; Repair Options'));
  assert.ok(specsView.includes('Supported Brands, Models &amp; Parts Limits'));
  assert.ok(specsView.includes('/services/data-recovery'));
  assert.ok(readFrontend('components/public/BlogArchiveView.tsx').includes('FILTER_OPTIONS'), 'BlogArchiveView must support compact guide type filtering');
  assert.ok(readFrontend('app/services/[category]/page.tsx').includes('RelatedGuidesSection'), 'CategoryPage must link division repair guides');
});

test('IndependentRepairSection uses single-source semantic comparison layout and anchor scroll clearance', () => {
  const independent = readFrontend('components/public/IndependentRepairSection.tsx');
  assert.ok(independent.includes('id="independent-vs-authorised"'), 'Anchor ID must be preserved');
  assert.ok(!independent.includes('sd-responsive-table'), 'Must not use 2-column action-right DataTable grid');
  assert.ok(!independent.includes('overflow-x-auto'), 'Must not introduce nested horizontal table scrolling');
  assert.ok(independent.includes('<caption') && independent.includes('scope="row"'), 'Must preserve accessible table semantics');
  assert.ok(independent.includes('block md:table') && independent.includes('md:hidden'), 'Must stack vertically on mobile without duplicating rows');

  const css = readFrontend('app/globals.css');
  assert.ok(css.includes('scroll-padding-top:'), 'Sticky header clearance must be configured via scroll-padding-top');

  const blogPage = readFrontend('app/blog/page.tsx');
  const archive = readFrontend('components/public/BlogArchiveView.tsx');
  const archiveFilters = readFrontend('components/public/BlogArchiveFilters.tsx');
  assert.ok(blogPage.includes('getBlogsPaginated') && blogPage.includes('searchParams') && blogPage.includes('getPublicBrands'));
  assert.ok(archive.includes('getBlogsPaginated') && archive.includes('KNOWLEDGE_TOPIC_LABELS') && archive.includes('ANALYTICS_EVENTS.ARCHIVE_SEARCH'));
  assert.ok(archiveFilters.includes('OS_PLATFORM_LABELS') && archiveFilters.includes('DEFAULT_SYMPTOM_CATALOG'));
  assert.ok(readFrontend('lib/relatedServices.ts').includes('relatedBlogSlugs'));

  const guideRenderer = readFrontend('components/public/GuideContentRenderer.tsx');
  assert.ok(guideRenderer.includes('dataPreservationNotice') && guideRenderer.includes('verificationSources'));
  assert.ok(readFrontend('components/public/BlogArticleHeader.tsx').includes('reviewedBy'));
});
