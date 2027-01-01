'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
} from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  buildQuoteCatalogueUrl,
  fetchQuoteBrands,
  fetchQuoteCategories,
  fetchQuoteFacets,
  fetchQuoteProducts,
} from '@/lib/quote-api';

const PAGE_SIZE = 24;

export function useQuoteCatalogue() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const route = useMemo(
    () => parseQuoteCatalogueRouteState(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );
  const specFilters = useMemo(() => parseSpecFilters(route.specs), [route.specs]);

  const [searchDraft, setSearchDraft] = useState<string | null>(null);
  const search = searchDraft ?? route.q;
  const debouncedSearch = useDebouncedValue(search);

  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [products, setProducts] = useState<PublicQuoteProductDto[]>([]);
  const [facets, setFacets] = useState<PublicAttributeFacet[]>([]);
  const [total, setTotal] = useState(0);
  const [settledKey, setSettledKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const navigateRoute = useCallback(
    (patch: {
      viewAll?: boolean;
      q?: string;
      categorySlug?: string;
      brandSlug?: string;
      specs?: string;
      sort?: QuoteProductSort;
      page?: number;
    }) => {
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
    const c = new AbortController();
    Promise.all([fetchQuoteCategories(c.signal), fetchQuoteBrands(c.signal)])
      .then(([cats, brs]) => { if (!c.signal.aborted) { setCategories(cats); setBrands(brs); } })
      .catch(() => {});
    return () => c.abort();
  }, []);

    const effectiveQ = debouncedSearch.trim();
  const isListing = Boolean(route.isListing || effectiveQ);
  const effectiveSort: QuoteProductSort = route.sort || (isListing ? 'name_asc' : 'newest');
  const activePage = searchDraft !== null && effectiveQ !== route.q ? 1 : route.page;
  const requestKey = `${effectiveQ}|${route.category}|${route.brand}|${effectiveSort}|${route.specs}|${activePage}|${reloadNonce}`;

  useEffect(() => {
    if (searchDraft === null || effectiveQ === route.q) return;
    navigateRoute({ q: effectiveQ, page: 1 });
  }, [searchDraft, effectiveQ, route.q, navigateRoute]);

  useEffect(() => {
    const c = new AbortController();
    const queryBase = {
      q: effectiveQ || undefined,
      categorySlug: route.category || undefined,
      brandSlug: route.brand || undefined,
      specs: route.specs || undefined,
    };
    Promise.all([
      fetchQuoteProducts({ ...queryBase, sort: effectiveSort, limit: PAGE_SIZE, offset: (activePage - 1) * PAGE_SIZE }, c.signal),
      fetchQuoteFacets(queryBase, c.signal),
    ])
      .then(([prodRes, facetRes]) => {
        if (c.signal.aborted) return;
        setProducts(prodRes.items);
        setTotal(prodRes.total);
        setFacets(facetRes.attributes || []);
        setError(null);
        setSettledKey(requestKey);
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load product catalogue.');
        setSettledKey(requestKey);
      });
    return () => c.abort();
  }, [effectiveQ, route.category, route.brand, effectiveSort, route.specs, activePage, requestKey]);

  return {
    isListing, viewAll: route.viewAll, search, categorySlug: route.category, brandSlug: route.brand,
    sort: effectiveSort, specFilters, page: activePage, pageSize: PAGE_SIZE,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    categories, brands, products, facets, total, loading: settledKey !== requestKey, error,
    setViewAll: (next: boolean) => navigateRoute({ viewAll: next, page: 1 }),
    setSearch: (next: string) => {
      setSearchDraft(next);
      if (!next.trim() && route.q) navigateRoute({ q: '', page: 1 });
    },
    setCategorySlug: (next: string) => navigateRoute({ categorySlug: next, page: 1 }),
    setBrandSlug: (next: string) => navigateRoute({ brandSlug: next, page: 1 }),
    setSort: (next: QuoteProductSort) => navigateRoute({ sort: next, page: 1 }),
    toggleSpec: (k: string, v: string) => navigateRoute({ specs: encodeSpecFilters(toggleSpecFilterValue(specFilters, k, v)) ?? '', page: 1 }),
    applyFilters: (next: { category: string; brand: string; specs: Record<string, string[]> }) =>
      navigateRoute({ categorySlug: next.category, brandSlug: next.brand, specs: encodeSpecFilters(next.specs) ?? '', page: 1 }),
    resetFilters: () => { setSearchDraft(null); router.replace('/quote', { scroll: false }); },
    setPage: (next: number) => navigateRoute({ page: next }),
    reload: () => setReloadNonce((n) => n + 1),
  };
}
