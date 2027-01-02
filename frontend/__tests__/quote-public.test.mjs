import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { NAVIGATION_CONFIG, parseQuoteCatalogueRouteState } from '@servicedunia/contracts';
import {
  SNAPSHOT_MAX_AGE_MS,
  clearQuoteCatalogueSnapshot,
  isQuoteSnapshotFresh,
  readQuoteCatalogueSnapshot,
  saveQuoteCatalogueSnapshot,
} from '../lib/quote-catalogue-state.ts';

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
  assert.ok(detail.indexOf('Product quotation actions') > detail.indexOf('QUOTE_PRICING_DISCLOSURES.PRIMARY') && detail.includes('ArrowLeftIcon') && detail.includes('QUOTE_PRICING_DISCLOSURES'));
  assert.ok(detail.includes('usePullDownBack') && detail.includes('markQuoteRestoreScroll'));
  assert.ok(detail.includes('PullToBackIndicator') && detail.includes('pullPhase'));
  assert.ok(detail.includes('/quote/category/${cat.slug}') && detail.includes('Unit:'));
  assert.ok(!detail.toLowerCase().includes('swipe up') && !detail.toLowerCase().includes('swipe down'));
  assert.ok(detail.indexOf('QuoteProductSpecsSection') < detail.indexOf('+ Add to Quote Cart'));
  const specsSec = readFrontend('components/quote/QuoteProductSpecsSection.tsx');
  assert.ok(specsSec.includes('Specifications') && specsSec.includes('aria-expanded') && specsSec.includes('confirmed on quotation request'));
  assert.ok(detail.includes('Recommended Products') && detail.includes('Related Products'));
  assert.ok(detail.indexOf('Recommended Products') < detail.indexOf('<QuoteProductCctvLinks'));
  assert.ok(detail.indexOf('<QuoteProductCctvLinks') < detail.indexOf('QUOTE_PRICING_DISCLOSURES.PRIMARY'));
  assert.ok(detail.includes('Required Quantity') && detail.includes('Request Quotation'));
  const gallery = readFrontend('components/quote/QuoteProductGallery.tsx');
  assert.ok(gallery.includes('data-gesture-ignore="true"') && gallery.includes('data-gesture-allow-y="true"') && gallery.includes('useImageGallery') && gallery.includes('sd-gallery-track'));
  assert.ok(gallery.includes('onBack') && gallery.includes('ArrowLeftIcon'));
  assert.ok(!gallery.includes('GalleryNavButtons') && !gallery.toLowerCase().includes('swipe left'));
  const relations = readFrontend('components/quote/QuoteProductRelationsSection.tsx');
  const rail = readFrontend('components/quote/StoreRail.tsx');
  assert.ok(rail.includes('overflow-x-auto') && rail.includes('snap-x') && rail.includes('overscroll-x-contain'));
  assert.ok(relations.includes('QuoteProductGrid') && relations.includes('template="rail"'));
  assert.ok(rail.includes('data-gesture-allow-y="true"') && readFrontend('components/quote/QuoteProductGrid.tsx').includes('carouselSlide'));
  const cctvLinks = readFrontend('components/quote/QuoteProductCctvLinks.tsx');
  assert.ok(cctvLinks.includes('resolveSmartQuoteFindings') && !cctvLinks.includes('/services/cctv-service'));
  assert.ok(detail.includes('<StoreSections') && detail.indexOf('<StoreSections') < detail.indexOf('Product quotation actions'));
  const pullHook = readFrontend('hooks/usePullDownBack.ts');
  assert.ok(pullHook.includes('PULL_THRESHOLD_PX') && pullHook.includes('PULL_ACTIVATE_PX') && pullHook.includes('readTop() > 2') && pullHook.includes('overscroll-y-contain'));
  assert.ok(pullHook.includes('passive: false') && pullHook.includes('data-gesture-allow-y="true"') && pullHook.includes('hasScrolledVerticalAncestor'));
  assert.ok(mobileBar.includes('PullToBackIndicator') && mobileBar.includes('Release to go back'));
  assert.ok(readFrontend('components/quote/QuoteFilterDialog.tsx').includes('h-dvh') && readFrontend('components/quote/QuoteFilterDialog.tsx').includes('Apply Filters') && readFrontend('components/quote/QuoteFilterDialog.tsx').includes('usePullDownBack'));
  assert.ok(storefront.includes('QuoteDiscoveryHome') && !storefront.includes('QuoteFixedFooter'));
  const discoveryTabs = readFrontend('components/quote/QuoteDiscoveryTabs.tsx');
  assert.ok(discovery.includes('QuoteDiscoveryTabs') && !discovery.includes('Browse by Brand') && !discovery.includes('Shop by'));
  assert.ok(discovery.indexOf('QuoteDiscoveryTabs') < discovery.indexOf('<QuoteProductGrid'));
  assert.ok(discoveryTabs.includes('TabsNav') && discoveryTabs.includes('Browse by Category') && discoveryTabs.includes('Browse by Brand'));
  assert.ok(discoveryTabs.includes('role="tabpanel"') && discoveryTabs.includes("useState<DiscoveryTab>('categories')"));
  const choices = readFrontend('components/quote/CatalogueChoices.tsx');
  assert.ok(discoveryTabs.includes('aria-labelledby') && choices.includes('productCount') && choices.includes('QuoteBrandLogo'));
  assert.ok(card.includes('min-w-0') && card.includes('aspect-[4/3]') && card.includes('object-contain') && card.includes('QuoteProductThumb'));
  assert.ok(!readFrontend('components/quote/QuoteCategoryLandingView.tsx').includes('min-[340px]:grid-cols-2'));
  assert.ok(fixedFooter.includes('useMobileKeyboardOpen') && fixedFooter.includes('Quote Cart') && fixedFooter.includes('NAVIGATION_CONFIG.quoteNav') && !fixedFooter.includes('View Quote Cart') && mobileBar.includes('useMobileKeyboardOpen'));
  assert.ok(!fixedFooter.includes('My Quotes') && !/>Store</.test(readFrontend('components/quote/QuoteHeader.tsx')) && !/>Store</.test(readFrontend('components/quote/QuoteFooter.tsx')));
  assert.ok(readFrontend('components/quote/QuoteBasketStepSubmit.tsx').includes('QUOTE_PRICING_DISCLOSURES.BASKET') && readFrontend('components/quote/QuoteBasketStepSubmit.tsx').includes('Submit Quote Request'));
  assert.ok(readFrontend('components/quote/QuoteUnlistedSection.tsx').includes('Required Quantity'));
  const historyView = readFrontend('components/quote/QuoteHistoryView.tsx');
  assert.ok(historyView.includes('Quotation History') && !historyView.includes('Quote Store') && !historyView.includes('QuoteFixedFooter'));
  assert.ok(readFrontend('app/globals.css').includes('.sd-quote-shell'));

  const catHook = readFrontend('hooks/useQuoteCatalogue.ts');
  const facetPanel = readFrontend('components/quote/QuoteFacetPanel.tsx');
  assert.ok(storefront.includes('QuoteListingToolbar') && !storefront.includes('QuoteSearchInput') && storefront.includes('PaginationBar'));
  assert.ok(!readFrontend('components/quote/QuoteListingToolbar.tsx').includes('QuoteSearchInput'));
  assert.ok(!discovery.includes('Request Unlisted Item') && !fixedFooter.includes('Unlisted Item'));
  assert.ok(storefront.includes('QuoteActiveFiltersBar') && storefront.includes('QuoteFilterDialog'));
  const basketView = readFrontend('components/quote/QuoteBasketView.tsx');
  const guestFields = readFrontend('components/quote/QuoteGuestContactFields.tsx');
  assert.ok(basketView.includes('QuoteBasketStepReview') && basketView.includes('QuoteBasketStepSubmit'));
  assert.ok(!basketView.includes('Back to Products') && !guestFields.includes('QuoteAddressFields') && !guestFields.includes('customerNotes'));
  assert.ok(guestFields.includes('name="customerName"') && guestFields.includes('name="customerPhone"') && guestFields.includes('name="customerEmail"'));
  assert.ok(guestFields.includes('section-quote name') && guestFields.includes('section-quote tel-national') && guestFields.includes('section-quote email'));
  assert.ok(facetPanel.includes('flattenQuoteCategories'));
  assert.ok(!catHook.includes('useDebouncedValue') && readFrontend('hooks/useQuoteHeaderSearch.ts').includes('useDebouncedValue') && catHook.includes('AbortController') && catHook.includes('parseQuoteCatalogueRouteState'));

  const basketHook = readFrontend('hooks/useQuoteBasket.ts');
  const cartStorage = readFrontend('lib/quote-cart-storage.ts');
  const mainHeader = readFrontend('components/Header.tsx');
  const quoteShell = readFrontend('components/quote/QuoteShell.tsx');
  const quoteHeader = readFrontend('components/quote/QuoteHeader.tsx');
  const headerSearchHook = readFrontend('hooks/useQuoteHeaderSearch.ts');
  assert.ok(basketHook.includes('useSyncExternalStore'));
  assert.ok(cartStorage.includes('BASKET_STORAGE_KEY') && cartStorage.includes('CART_COOKIE_NAME'));
  assert.ok(mainHeader.includes('hasCart') && mainHeader.includes('/quote/basket') && mainHeader.includes('ml-auto'));
  assert.ok(quoteShell.includes('QuoteHeader') && quoteShell.includes('QuoteFooter') && quoteShell.includes('QuoteFixedFooter') && quoteShell.includes('/quote/search'));
  assert.ok(quoteShell.includes("pathname === '/quote' || pathname.startsWith('/quote/category/') || pathname === '/quote/history'"));
  assert.ok(!readFrontend('components/quote/QuoteCategoryLandingView.tsx').includes('QuoteFixedFooter'));
  assert.ok(basketHook.includes('basketListeners') && !readFrontend('components/quote/QuoteBasketStepReview.tsx').includes('!isMounted ? (\n        <StateBanner'));
  assert.ok(readFrontend('components/quote/QuoteBasketStepReview.tsx').includes('Restoring quote cart'));
  assert.ok(quoteHeader.includes('href="/"') && quoteHeader.includes('SearchIcon') && quoteHeader.includes('NAVIGATION_CONFIG.quoteNav') && !quoteHeader.includes('/services'));
  assert.ok(quoteHeader.includes('QuoteSearchInput') && quoteHeader.includes('useQuoteHeaderSearch') && quoteHeader.includes('aria-expanded'));
  assert.ok(headerSearchHook.includes('useDebouncedValue') && headerSearchHook.includes('pointerdown') && headerSearchHook.includes("event.key === 'Escape'") && headerSearchHook.includes('inputRef.current?.focus'));
  const searchView = readFrontend('components/quote/QuoteSearchView.tsx');
  assert.ok(searchView.includes('useDebouncedValue') && searchView.includes('usePullDownBack') && searchView.includes('consumeSearchReturnTarget') && searchView.includes('/quote/basket'));
  assert.ok(readFrontend('lib/quote-api.ts').includes("credentials: 'include'"));
  assert.ok(!readFrontend('components/quote/QuoteBasketList.tsx').includes('overflow-y-auto'));
  assert.ok(readFrontend('components/quote/QuoteHistoryDetailView.tsx').includes('text-base sm:text-sm'));

  assert.equal(parseQuoteCatalogueRouteState(new URLSearchParams('')).isListing, false);
  assert.equal(parseQuoteCatalogueRouteState(new URLSearchParams('view=all')).isListing, true);
  assert.equal(parseQuoteCatalogueRouteState(new URLSearchParams('category=dome-cameras')).category, 'dome-cameras');

  // Regression guards for catalogue state, duplicate-fetch prevention, and UI accessibility
  assert.ok(catHook.includes('metaCycleRef.current === reloadNonce') && catHook.includes('metaError'), 'useQuoteCatalogue must prevent duplicate fetches on metadata load and surface metadata errors');
  assert.ok(catHook.includes('goHome') && catHook.includes('resetFilters'), 'useQuoteCatalogue must keep Clear Filters in listing mode while Home returns to /quote');
  assert.ok(catHook.includes('search: route.q') && catHook.includes('clearQuery:') && !catHook.includes('searchDraft'), 'useQuoteCatalogue must prevent stale debounced query snap-back on clear and external route change');
  assert.ok(!facetPanel.includes('<fieldset className="space-y-1 border-t'), 'Brands fieldset must not place border-t directly through legend text');
  assert.ok(readFrontend('components/quote/QuoteProductThumb.tsx').includes('width={400}'), 'Lazy-loaded QuoteProductThumb images must include explicit dimensions');
  assert.ok(readFrontend('app/sitemap.ts').includes('API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS'), 'Sitemap must include published SmartQuote product URLs');
  assert.ok(!readFrontend('components/admin/AdminQuotationsPanel.tsx').includes('useDebouncedValue(search, 350)'), 'AdminQuotationsPanel must use centralized SEARCH_DEBOUNCE_MS');
  assert.ok(discoveryTabs.includes('rootCategories') && !discoveryTabs.includes('!parentIds.has(c.id)'), 'Discovery home must display meaningful parent categories rather than hiding them');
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
  assert.ok(readFrontend('components/quote/QuoteBasketStepReview.tsx').includes('QuoteCompatibilityNotice'));
  assert.ok(detail.includes('QuoteProductCctvLinks'));
  assert.ok(readFrontend('components/public/DivisionCatalogueView.tsx').includes('quoteCategorySlug'));
  assert.ok(readFrontend('components/public/ServiceSpecsSection.tsx').includes('/quote?category=cctv-cameras'));
  assert.ok(!readFrontend('lib/quote-server.ts').includes('revalidateSeconds: 0'), 'quote-server must use centralized cache TTL + on-demand revalidation');
  assert.ok(catHook.includes('if (c.signal.aborted) return'), 'useQuoteCatalogue must ignore stale aborted responses');
  assert.ok(!/metaCycleRef\.current = reloadNonce;\s*const c = new AbortController/.test(catHook), 'useQuoteCatalogue must not commit metaCycleRef before fetch succeeds');
  assert.ok(!/dataCycleRef\.current = cycleKey;\s*const c = new AbortController/.test(catHook), 'useQuoteCatalogue must not commit dataCycleRef before fetch succeeds');
  assert.ok(!/attemptedSlugsRef\.current\.add\(slug\)\);\s*const c = new AbortController/.test(readFrontend('components/quote/QuoteCompatibilityNotice.tsx')), 'QuoteCompatibilityNotice must not mark slugs attempted before fetch succeeds');
  assert.ok(
    catHook.includes('hasFreshInitialMeta ? initialData!.categories') &&
      catHook.includes('canReuseInitial ? initialData!.products') &&
      catHook.includes('isQuoteSnapshotFresh'),
    'useQuoteCatalogue must prefer fresh SSR initialData over stale client snapshots',
  );
  clearQuoteCatalogueSnapshot();
  saveQuoteCatalogueSnapshot({
    url: '/quote', requestKey: '||newest||1', categories: [], brands: [], products: [], facets: [], total: 0, scrollY: 0,
    savedAt: Date.now() - SNAPSHOT_MAX_AGE_MS - 1000,
  });
  assert.equal(isQuoteSnapshotFresh(readQuoteCatalogueSnapshot()), false);
  assert.equal(readQuoteCatalogueSnapshot(), null, 'Expired catalogue snapshots must auto-evict');
  clearQuoteCatalogueSnapshot();
});
