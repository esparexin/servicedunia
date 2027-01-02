import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { NAVIGATION_CONFIG, parseQuoteCatalogueRouteState } from '@servicedunia/contracts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const readFrontend = (relPath) => fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');

test('public /quote navigation, hero CTA, SEO sitemap, and privacy isolation are wired properly', () => {
  assert.ok(NAVIGATION_CONFIG.mainNav.some((item) => item.href === '/quote' && item.label === 'Get Quote'));
  assert.ok(NAVIGATION_CONFIG.footerCompany.some((item) => item.href === '/quote'));
  assert.ok(readFrontend('components/public/HeroBanner.tsx').includes('href="/quote"'));
  assert.ok(readFrontend('app/sitemap.ts').includes('/quote'));
  assert.ok(readFrontend('app/robots.ts').includes('/quote/history'));
  assert.ok(readFrontend('app/robots.ts').includes('/quote/basket'));
  assert.ok(readFrontend('next.config.ts').includes('/quote/history'));
  assert.ok(readFrontend('next.config.ts').includes('/quote/basket'));
  assert.ok(readFrontend('next.config.ts').includes('/quote/search'));
  assert.ok(readFrontend('app/quote/search/page.tsx').includes('noIndex: true'));
  assert.ok(readFrontend('proxy.ts').includes("'/quote'"));
  assert.ok(readFrontend('app/quote/history/page.tsx').includes('noIndex: true'));
  assert.ok(readFrontend('app/quote/basket/page.tsx').includes('noIndex: true'));
});

test('public quote storefront strictly omits pricing while keeping guest enquiry and history privacy', () => {
  const card = readFrontend('components/quote/QuoteProductCard.tsx');
  const detail = readFrontend('components/quote/QuoteProductDetailView.tsx');
  const storefront = readFrontend('components/quote/QuoteStorefrontView.tsx');
  const discovery = readFrontend('components/quote/QuoteDiscoveryHome.tsx');
  const fixedFooter = readFrontend('components/quote/QuoteFixedFooter.tsx');
  const mobileBar = readFrontend('components/ui/MobileActionBar.tsx');
  assert.ok(!card.includes('mrpPaise') && !card.includes('offerPricePaise') && !card.includes('formatInrFromPaise'));
  assert.ok(!detail.includes('mrpPaise') && !detail.includes('offerPricePaise'));
  assert.ok(card.includes('/quote/${product.slug}'));
  assert.ok(detail.includes('MobileActionBar') && detail.includes('ArrowLeftIcon') && detail.includes('QUOTE_PRICING_DISCLOSURES'));
  assert.ok(detail.includes('usePullDownBack') && detail.includes('markQuoteRestoreScroll'));
  assert.ok(!detail.toLowerCase().includes('swipe up') && !detail.toLowerCase().includes('swipe down'));
  assert.ok(detail.indexOf('Specifications') < detail.indexOf('+ Add to Quote'));
  assert.ok(detail.includes('Recommended Products') && detail.includes('Related Products'));
  const gallery = readFrontend('components/quote/QuoteProductGallery.tsx');
  assert.ok(gallery.includes('data-gesture-ignore="true"') && gallery.includes('useImageGallery') && gallery.includes('sd-gallery-track'));
  assert.ok(!gallery.includes('GalleryNavButtons') && !gallery.toLowerCase().includes('swipe left'));
  assert.ok(readFrontend('hooks/usePullDownBack.ts').includes('PULL_THRESHOLD_PX') && readFrontend('hooks/usePullDownBack.ts').includes('readTop() > 2'));
  assert.ok(readFrontend('components/quote/QuoteFilterDialog.tsx').includes('h-dvh') && readFrontend('components/quote/QuoteFilterDialog.tsx').includes('Apply Filters') && readFrontend('components/quote/QuoteFilterDialog.tsx').includes('usePullDownBack'));
  assert.ok(storefront.includes('QuoteDiscoveryHome') && storefront.includes('QuoteFixedFooter'));
  assert.ok(discovery.includes('Shop by Category') && discovery.includes('Shop by Brand'));
  assert.ok(discovery.indexOf('Featured Hardware') < discovery.indexOf('Shop by Brand'));
  assert.ok(discovery.includes('QuoteBrandLogo'));
  assert.ok(fixedFooter.includes('useMobileKeyboardOpen') && fixedFooter.includes('View Cart') && mobileBar.includes('useMobileKeyboardOpen'));
  assert.ok(readFrontend('app/globals.css').includes('.sd-quote-shell'));

  const catHook = readFrontend('hooks/useQuoteCatalogue.ts');
  const facetPanel = readFrontend('components/quote/QuoteFacetPanel.tsx');
  assert.ok(storefront.includes('QuoteListingToolbar') && storefront.includes('QuoteSearchInput') && storefront.includes('PaginationBar'));
  assert.ok(!discovery.includes('Request Unlisted Item') && !fixedFooter.includes('Unlisted Item'));
  assert.ok(storefront.includes('QuoteActiveFiltersBar') && storefront.includes('QuoteFilterDialog'));
  const basketView = readFrontend('components/quote/QuoteBasketView.tsx');
  const guestFields = readFrontend('components/quote/QuoteGuestContactFields.tsx');
  assert.ok(basketView.includes('QuoteBasketStepReview') && basketView.includes('QuoteBasketStepSubmit'));
  assert.ok(!basketView.includes('Back to Products') && !guestFields.includes('QuoteAddressFields') && !guestFields.includes('customerNotes'));
  assert.ok(guestFields.includes('name="customerName"') && guestFields.includes('name="customerPhone"') && guestFields.includes('name="customerEmail"'));
  assert.ok(guestFields.includes('section-quote name') && guestFields.includes('section-quote tel-national') && guestFields.includes('section-quote email'));
  assert.ok(facetPanel.includes('flattenQuoteCategories'));
  assert.ok(catHook.includes('useDebouncedValue') && catHook.includes('AbortController') && catHook.includes('parseQuoteCatalogueRouteState'));

  const basketHook = readFrontend('hooks/useQuoteBasket.ts');
  const cartStorage = readFrontend('lib/quote-cart-storage.ts');
  const mainHeader = readFrontend('components/Header.tsx');
  const quoteShell = readFrontend('components/quote/QuoteShell.tsx');
  const quoteHeader = readFrontend('components/quote/QuoteHeader.tsx');
  assert.ok(basketHook.includes('useSyncExternalStore'));
  assert.ok(cartStorage.includes('BASKET_STORAGE_KEY') && cartStorage.includes('CART_COOKIE_NAME'));
  assert.ok(mainHeader.includes('hasCart') && mainHeader.includes('/quote/basket'));
  assert.ok(quoteShell.includes('QuoteHeader') && quoteShell.includes('QuoteFooter') && quoteShell.includes('/quote/search'));
  assert.ok(quoteHeader.includes('href="/"') && quoteHeader.includes('SearchIcon') && !quoteHeader.includes('/services'));
  const searchView = readFrontend('components/quote/QuoteSearchView.tsx');
  assert.ok(searchView.includes('useDebouncedValue') && searchView.includes('usePullDownBack') && searchView.includes('consumeSearchReturnTarget'));
  assert.ok(readFrontend('lib/quote-api.ts').includes("credentials: 'include'"));
  assert.ok(!readFrontend('components/quote/QuoteBasketList.tsx').includes('overflow-y-auto'));
  assert.ok(readFrontend('components/quote/QuoteHistoryDetailView.tsx').includes('text-base sm:text-sm'));

  assert.equal(parseQuoteCatalogueRouteState(new URLSearchParams('')).isListing, false);
  assert.equal(parseQuoteCatalogueRouteState(new URLSearchParams('view=all')).isListing, true);
  assert.equal(parseQuoteCatalogueRouteState(new URLSearchParams('category=dome-cameras')).category, 'dome-cameras');

  // Regression guards for catalogue state, duplicate-fetch prevention, and UI accessibility
  assert.ok(catHook.includes('categoriesRef') && catHook.includes('metaError'), 'useQuoteCatalogue must prevent duplicate fetches on metadata load and surface metadata errors');
  assert.ok(catHook.includes('goHome') && catHook.includes('resetFilters'), 'useQuoteCatalogue must keep Clear Filters in listing mode while Home returns to /quote');
  assert.ok(catHook.includes('synced: true'), 'useQuoteCatalogue must prevent stale debounced query snap-back on clear');
  assert.ok(!facetPanel.includes('<fieldset className="space-y-1 border-t'), 'Brands fieldset must not place border-t directly through legend text');
  assert.ok(readFrontend('components/quote/QuoteProductThumb.tsx').includes('width={400}'), 'Lazy-loaded QuoteProductThumb images must include explicit dimensions');
  assert.ok(readFrontend('app/sitemap.ts').includes('API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS'), 'Sitemap must include published SmartQuote product URLs');
  assert.ok(!readFrontend('components/admin/AdminQuotationsPanel.tsx').includes('useDebouncedValue(search, 350)'), 'AdminQuotationsPanel must use centralized SEARCH_DEBOUNCE_MS');
  assert.ok(discovery.includes('rootCategories') && !discovery.includes('!parentIds.has(c.id)'), 'Discovery home must display meaningful parent categories rather than hiding them');
  assert.ok(storefront.includes('QuoteSubcategoryBar') && readFrontend('components/quote/QuoteSubcategoryBar.tsx').includes('All {branchParent.name}'));
  assert.ok(catHook.includes("isListing ? fetchQuoteFacets(queryBase, c.signal) : Promise.resolve({ attributes: [] })"), 'useQuoteCatalogue must skip facet fetch on Discovery Home');
  assert.ok(searchView.includes('PaginationBar') && searchView.includes('SEARCH_PAGE_SIZE'), 'QuoteSearchView must paginate search results beyond 24 items');
  assert.ok(readFrontend('components/quote/QuoteBrandLogo.tsx').includes("resolved.status === 'alias' ? resolved.brand.slug : ''"), 'QuoteBrandLogo must only load SVG assets for canonical/alias CCTV brands');
  assert.ok(readFrontend('components/quote/QuoteBasketList.tsx').includes('min-h-[44px] min-w-[44px]') && !readFrontend('components/quote/QuoteBasketList.tsx').includes('from basket'));
  assert.ok(readFrontend('components/quote/QuoteProductGallery.tsx').includes('min-h-[44px] min-w-[44px]'));
  assert.ok(readFrontend('components/quote/QuoteProductCard.tsx').includes('min-h-[44px]'));
  assert.ok(readFrontend('components/quote/QuoteUnlistedSection.tsx').includes('Add to Quote Cart'));
  assert.ok(readFrontend('app/quote/[slug]/page.tsx').includes('notFound()') && readFrontend('app/quote/[slug]/page.tsx').includes('noIndex: missing'));
  assert.ok(readFrontend('app/sitemap.ts').includes('fetchAllSitemapQuoteProducts') && readFrontend('app/quote/search/page.tsx').includes('noIndex: true'));
});
