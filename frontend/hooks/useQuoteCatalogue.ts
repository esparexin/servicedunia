'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  encodeSpecFilters,
  parseQuoteCatalogueRouteState,
  parseSpecFilters,
  toggleSpecFilterValue,
  type PublicAttributeFacet,
  type PublicQuoteProductDto,
  type QuoteCategoryResponse,
  type QuoteProductSort,
  type SpecFilterMap,
} from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  buildQuoteCatalogueUrl,
  fetchQuoteBrands,
  fetchQuoteCategories,
  fetchQuoteFacets,
  fetchQuoteProducts,
} from '@/lib/quote-api';
import {
  consumePendingQuoteRestoreScroll,
  readQuoteCatalogueSnapshot,
  saveQuoteCatalogueSnapshot,
  updateQuoteCatalogueScroll,
} from '@/lib/quote-catalogue-state';

const PAGE_SIZE = 24;

export function useQuoteCatalogue() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSnap = useMemo(() => readQuoteCatalogueSnapshot(), []);
  const route = useMemo(() => parseQuoteCatalogueRouteState(new URLSearchParams(searchParams.toString())), [searchParams]);
  const specFilters = useMemo(() => parseSpecFilters(route.specs), [route.specs]);

  const [searchDraft, setSearchDraft] = useState<{ value: string; synced?: boolean } | null>(null);
  const [prevRouteQ, setPrevRouteQ] = useState(route.q);
  const search = searchDraft ? searchDraft.value : route.q;
  const debouncedSearch = useDebouncedValue(search);
  const effectiveQ = debouncedSearch.trim();
  if (prevRouteQ !== route.q) {
    setPrevRouteQ(route.q);
    if (searchDraft && !searchDraft.synced && searchDraft.value.trim() !== route.q && effectiveQ !== route.q) setSearchDraft(null);
  }
  const isListing = Boolean(route.isListing || effectiveQ);
  const effectiveSort: QuoteProductSort = route.sort || (isListing ? 'name_asc' : 'newest');
  const activePage = searchDraft && !searchDraft.synced && effectiveQ !== route.q ? 1 : route.page;
  const requestKey = `${effectiveQ}|${route.category}|${route.brand}|${effectiveSort}|${route.specs}|${activePage}`;

  const canReuseSnap = Boolean(initialSnap && initialSnap.requestKey === requestKey);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>(() => initialSnap?.categories || []);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string }>>(() => initialSnap?.brands || []);
  const categoriesRef = useRef(categories);
  const brandsRef = useRef(brands);
  const [products, setProducts] = useState<PublicQuoteProductDto[]>(() => (canReuseSnap ? initialSnap!.products : []));
  const [facets, setFacets] = useState<PublicAttributeFacet[]>(() => (canReuseSnap ? initialSnap!.facets : []));
  const [total, setTotal] = useState(() => (canReuseSnap ? initialSnap!.total : 0));
  const [settledKey, setSettledKey] = useState(() => (canReuseSnap ? initialSnap!.requestKey : ''));
  const [error, setError] = useState<string | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const navigateRoute = useCallback(
    (patch: { viewAll?: boolean; q?: string; categorySlug?: string; brandSlug?: string; specs?: string; sort?: QuoteProductSort; page?: number }) => {
      const nextUrl = buildQuoteCatalogueUrl({
        viewAll: patch.viewAll ?? route.viewAll,
        q: patch.q ?? route.q,
        categorySlug: patch.categorySlug ?? route.category,
        brandSlug: patch.brandSlug ?? route.brand,
        specs: patch.specs ?? (route.specs || undefined),
        sort: patch.sort ?? route.sort,
        page: patch.page ?? route.page,
      });
      router.replace(nextUrl, { scroll: false });
    },
    [router, route],
  );

  useEffect(() => {
    const restoreY = consumePendingQuoteRestoreScroll();
    if (restoreY !== null && restoreY > 0) window.requestAnimationFrame(() => window.scrollTo(0, restoreY));
    const onScroll = () => updateQuoteCatalogueScroll(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const c = new AbortController();
    Promise.all([fetchQuoteCategories(c.signal), fetchQuoteBrands(c.signal)])
      .then(([cats, brs]) => {
        if (c.signal.aborted) return;
        categoriesRef.current = cats; brandsRef.current = brs; setCategories(cats); setBrands(brs); setMetaError(null);
      })
      .catch((err: unknown) => { if (!c.signal.aborted) setMetaError(err instanceof Error ? err.message : 'Unable to load catalogue filters.'); });
    return () => c.abort();
  }, [reloadNonce]);

  useEffect(() => {
    if (!searchDraft || searchDraft.synced || effectiveQ === route.q) return;
    navigateRoute({ q: effectiveQ, page: 1 });
  }, [searchDraft, effectiveQ, route.q, navigateRoute]);

  useEffect(() => {
    const c = new AbortController();
    const queryBase = { q: effectiveQ || undefined, categorySlug: route.category || undefined, brandSlug: route.brand || undefined, specs: route.specs || undefined };
    Promise.all([
      fetchQuoteProducts({ ...queryBase, sort: effectiveSort, limit: PAGE_SIZE, offset: (activePage - 1) * PAGE_SIZE }, c.signal),
      isListing ? fetchQuoteFacets(queryBase, c.signal) : Promise.resolve({ attributes: [] }),
    ])
      .then(([prodRes, facetRes]) => {
        if (c.signal.aborted) return;
        const nextFacets = facetRes.attributes || [];
        setProducts(prodRes.items); setTotal(prodRes.total); setFacets(nextFacets); setError(null); setSettledKey(requestKey);
        saveQuoteCatalogueSnapshot({ url: `${window.location.pathname}${window.location.search}`, requestKey, categories: categoriesRef.current, brands: brandsRef.current, products: prodRes.items, facets: nextFacets, total: prodRes.total, scrollY: window.scrollY });
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load product catalogue.');
        setSettledKey(requestKey);
      });
    return () => c.abort();
  }, [effectiveQ, route.category, route.brand, effectiveSort, route.specs, activePage, isListing, requestKey, reloadNonce]);

  return {
    isListing, viewAll: route.viewAll, search, categorySlug: route.category, brandSlug: route.brand,
    sort: effectiveSort, specFilters, page: activePage, pageSize: PAGE_SIZE,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    categories, brands, products, facets, total, loading: settledKey !== requestKey && !canReuseSnap, error: error || metaError,
    setViewAll: (next: boolean) => navigateRoute({ viewAll: next, page: 1 }),
    setSearch: (next: string) => {
      if (!next.trim() && route.q) { setSearchDraft({ value: '', synced: true }); navigateRoute({ q: '', page: 1 }); }
      else setSearchDraft({ value: next });
    },
    setCategorySlug: (next: string) => navigateRoute({ categorySlug: next, page: 1 }),
    setBrandSlug: (next: string) => navigateRoute({ brandSlug: next, page: 1 }),
    setSort: (next: QuoteProductSort) => navigateRoute({ sort: next, page: 1 }),
    toggleSpec: (k: string, v: string) => navigateRoute({ specs: encodeSpecFilters(toggleSpecFilterValue(specFilters, k, v)) ?? '', page: 1 }),
    applyFilters: (next: { categorySlug: string; brandSlug: string; specFilters: SpecFilterMap }) =>
      navigateRoute({ viewAll: !next.categorySlug && !next.brandSlug && Object.keys(next.specFilters).length === 0 ? true : route.viewAll, categorySlug: next.categorySlug, brandSlug: next.brandSlug, specs: encodeSpecFilters(next.specFilters) ?? '', page: 1 }),
    resetFilters: () => { setSearchDraft({ value: '', synced: true }); navigateRoute({ viewAll: true, q: '', categorySlug: '', brandSlug: '', specs: '', page: 1 }); },
    goHome: () => { setSearchDraft(null); router.replace('/quote', { scroll: false }); },
    setPage: (next: number) => navigateRoute({ page: next }),
    reload: () => setReloadNonce((n) => n + 1),
  };
}
