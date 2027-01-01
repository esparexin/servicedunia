'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  encodeSpecFilters,
  toggleSpecFilterValue,
  type PublicAttributeFacet,
  type PublicQuoteProductDto,
  type QuoteCategoryResponse,
  type QuoteProductSort,
  type SpecFilterMap,
} from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  fetchQuoteBrands,
  fetchQuoteCategories,
  fetchQuoteFacets,
  fetchQuoteProducts,
} from '@/lib/quote-api';

const PAGE_SIZE = 24;

export function useQuoteCatalogue() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [categorySlug, setCategorySlug] = useState('');
  const [brandSlug, setBrandSlug] = useState('');
  const [sort, setSort] = useState<QuoteProductSort>('name_asc');
  const [specFilters, setSpecFilters] = useState<SpecFilterMap>({});
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [products, setProducts] = useState<PublicQuoteProductDto[]>([]);
  const [facets, setFacets] = useState<PublicAttributeFacet[]>([]);
  const [total, setTotal] = useState(0);
  const [settledKey, setSettledKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const specs = encodeSpecFilters(specFilters);
  const requestKey = `${debouncedSearch.trim()}|${categorySlug}|${brandSlug}|${sort}|${specs || ''}|${page}|${reloadNonce}`;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchQuoteCategories(controller.signal), fetchQuoteBrands(controller.signal)])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const queryBase = {
      q: debouncedSearch.trim() || undefined,
      categorySlug: categorySlug || undefined,
      brandSlug: brandSlug || undefined,
      specs,
    };

    Promise.all([
      fetchQuoteProducts(
        { ...queryBase, sort, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
        controller.signal,
      ),
      fetchQuoteFacets(queryBase, controller.signal),
    ])
      .then(([prodRes, facetRes]) => {
        if (controller.signal.aborted) return;
        setProducts(prodRes.items);
        setTotal(prodRes.total);
        setFacets(facetRes.attributes || []);
        setError(null);
        setSettledKey(requestKey);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load product catalogue.');
        setSettledKey(requestKey);
      });

    return () => controller.abort();
  }, [debouncedSearch, categorySlug, brandSlug, sort, specs, page, requestKey]);

  const updateCategorySlug = useCallback((next: string) => { setCategorySlug(next); setPage(1); }, []);
  const updateBrandSlug = useCallback((next: string) => { setBrandSlug(next); setPage(1); }, []);
  const updateSearch = useCallback((next: string) => { setSearch(next); setPage(1); }, []);
  const toggleSpec = useCallback((key: string, value: string) => {
    setSpecFilters((prev) => toggleSpecFilterValue(prev, key, value));
    setPage(1);
  }, []);
  const resetFilters = useCallback(() => {
    setSearch('');
    setCategorySlug('');
    setBrandSlug('');
    setSpecFilters({});
    setPage(1);
  }, []);

  return {
    search, categorySlug, brandSlug, sort, specFilters, page, pageSize: PAGE_SIZE,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    categories, brands, products, facets, total,
    loading: settledKey !== requestKey,
    error,
    setSearch: updateSearch,
    setCategorySlug: updateCategorySlug,
    setBrandSlug: updateBrandSlug,
    setSort: (next: QuoteProductSort) => { setSort(next); setPage(1); },
    toggleSpec, resetFilters, setPage,
    reload: () => setReloadNonce((n) => n + 1),
  };
}
