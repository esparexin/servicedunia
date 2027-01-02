'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  encodeSpecFilters, parseQuoteCatalogueRouteState, parseSpecFilters, toggleSpecFilterValue,
  type PublicAttributeFacet, type PublicQuoteProductDto, type QuoteCategoryResponse, type QuoteProductSort, type SpecFilterMap,
} from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { buildQuoteCatalogueUrl, fetchQuoteBrands, fetchQuoteCategories, fetchQuoteFacets, fetchQuoteProducts } from '@/lib/quote-api';
import {
  QUOTE_CATALOGUE_PAGE_SIZE, buildQuoteCatalogueRequestKey, consumePendingQuoteRestoreScroll,
  readQuoteCatalogueSnapshot, saveQuoteCatalogueSnapshot, updateQuoteCatalogueScroll,
  type QuoteStorefrontInitialData,
} from '@/lib/quote-catalogue-state';

export function useQuoteCatalogue(initialData?: QuoteStorefrontInitialData) {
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
  const requestKey = buildQuoteCatalogueRequestKey({ q: effectiveQ, category: route.category, brand: route.brand, sort: effectiveSort, specs: route.specs, page: activePage });

  const canReuseSnap = Boolean(initialSnap && initialSnap.requestKey === requestKey);
  const canReuseInitial = Boolean(!canReuseSnap && initialData && initialData.requestKey === requestKey);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>(() => initialSnap?.categories.length ? initialSnap.categories : initialData?.categories || []);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string }>>(() => initialSnap?.brands.length ? initialSnap.brands : initialData?.brands || []);
  const categoriesRef = useRef(categories);
  const brandsRef = useRef(brands);
  const [products, setProducts] = useState<PublicQuoteProductDto[]>(() => (canReuseSnap ? initialSnap!.products : canReuseInitial ? initialData!.products : []));
  const [facets, setFacets] = useState<PublicAttributeFacet[]>(() => (canReuseSnap ? initialSnap!.facets : canReuseInitial ? initialData!.facets : []));
  const [total, setTotal] = useState(() => (canReuseSnap ? initialSnap!.total : canReuseInitial ? initialData!.total : 0));
  const [settledKey, setSettledKey] = useState(() => (canReuseSnap ? initialSnap!.requestKey : canReuseInitial ? initialData!.requestKey : ''));
  const [error, setError] = useState<string | null>(() => (canReuseInitial ? initialData?.error ?? null : null));
  const [metaError, setMetaError] = useState<string | null>(() => (canReuseInitial ? initialData?.metaError ?? null : null));
  const [reloadNonce, setReloadNonce] = useState(0);
  const metaCycleRef = useRef(initialData && !initialData.metaError && (initialData.categories.length > 0 || initialData.brands.length > 0) ? 0 : -1);
  const dataCycleRef = useRef(canReuseInitial && !initialData?.error ? `${requestKey}|0` : '');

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
    if (metaCycleRef.current === reloadNonce) return undefined;
    const c = new AbortController();
    Promise.all([fetchQuoteCategories(c.signal), fetchQuoteBrands(c.signal)])
      .then(([cats, brs]) => {
        if (c.signal.aborted) return;
        metaCycleRef.current = reloadNonce;
        categoriesRef.current = cats; brandsRef.current = brs; setCategories(cats); setBrands(brs); setMetaError(null);
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        metaCycleRef.current = reloadNonce;
        setMetaError(err instanceof Error ? err.message : 'Unable to load catalogue filters.');
      });
    return () => c.abort();
  }, [reloadNonce]);

  useEffect(() => {
    if (!searchDraft || searchDraft.synced || effectiveQ === route.q) return;
    navigateRoute({ q: effectiveQ, page: 1 });
  }, [searchDraft, effectiveQ, route.q, navigateRoute]);

  useEffect(() => {
    const cycleKey = `${requestKey}|${reloadNonce}`;
    if (dataCycleRef.current === cycleKey) return undefined;
    const c = new AbortController();
    const queryBase = { q: effectiveQ || undefined, categorySlug: route.category || undefined, brandSlug: route.brand || undefined, specs: route.specs || undefined };
    Promise.all([
      fetchQuoteProducts({ ...queryBase, sort: effectiveSort, limit: QUOTE_CATALOGUE_PAGE_SIZE, offset: (activePage - 1) * QUOTE_CATALOGUE_PAGE_SIZE }, c.signal),
      isListing ? fetchQuoteFacets(queryBase, c.signal) : Promise.resolve({ attributes: [] }),
    ])
      .then(([prodRes, facetRes]) => {
        if (c.signal.aborted) return;
        dataCycleRef.current = cycleKey;
        const nextFacets = facetRes.attributes || [];
        setProducts(prodRes.items); setTotal(prodRes.total); setFacets(nextFacets); setError(null); setSettledKey(requestKey);
        saveQuoteCatalogueSnapshot({ url: `${window.location.pathname}${window.location.search}`, requestKey, categories: categoriesRef.current, brands: brandsRef.current, products: prodRes.items, facets: nextFacets, total: prodRes.total, scrollY: window.scrollY });
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        dataCycleRef.current = cycleKey;
        setError(err instanceof Error ? err.message : 'Unable to load product catalogue.');
        setSettledKey(requestKey);
      });
    return () => c.abort();
  }, [effectiveQ, route.category, route.brand, effectiveSort, route.specs, activePage, isListing, requestKey, reloadNonce]);

  return {
    isListing, viewAll: route.viewAll, search, categorySlug: route.category, brandSlug: route.brand,
    sort: effectiveSort, specFilters, page: activePage, pageSize: QUOTE_CATALOGUE_PAGE_SIZE,
    pages: Math.max(1, Math.ceil(total / QUOTE_CATALOGUE_PAGE_SIZE)),
    categories, brands, products, facets, total, loading: settledKey !== requestKey && !canReuseSnap && !canReuseInitial, error: error || metaError,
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
