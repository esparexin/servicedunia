'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { PublicQuoteProductDto, QuoteCategoryResponse } from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePullDownBack } from '@/hooks/usePullDownBack';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { fetchQuoteCategories, fetchQuoteProducts } from '@/lib/quote-api';
import { consumePendingQuoteRestoreScroll, consumeSearchReturnTarget, readQuoteCatalogueSnapshot, saveQuoteCatalogueSnapshot, updateQuoteCatalogueScroll } from '@/lib/quote-catalogue-state';
import { ErrorView } from '@/components/ui/ErrorView';
import { ArrowLeftIcon, CartIcon, CloseIcon } from '@/components/ui/Icons';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteProductCard } from './QuoteProductCard';

const SEARCH_PAGE_SIZE = 24;

export function QuoteSearchView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const basket = useQuoteBasket();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const initialQ = searchParams.get('q') || '';
  const initialPage = Math.max(1, Math.floor(Number(searchParams.get('page')) || 1));
  const initialSnap = useMemo(() => readQuoteCatalogueSnapshot(), []);
  const hasCart = basket.isMounted && basket.totalQuantity > 0;

  const [query, setQuery] = useState(initialQ);
  const [page, setPage] = useState(initialPage);
  const debouncedQ = useDebouncedValue(query).trim();
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>(() => initialSnap?.categories || []);
  const categoriesRef = useRef(categories);
  useEffect(() => { categoriesRef.current = categories; }, [categories]);
  const isSearchSnap = Boolean(initialSnap?.url.startsWith('/quote/search'));
  const [products, setProducts] = useState<PublicQuoteProductDto[]>(() => (isSearchSnap ? initialSnap!.products : []));
  const [total, setTotal] = useState(() => (isSearchSnap ? initialSnap!.total : 0));
  const [settledKey, setSettledKey] = useState(() => (isSearchSnap ? `${initialQ.trim()}|${initialPage}` : ''));
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    const restoreY = consumePendingQuoteRestoreScroll();
    if (restoreY && restoreY > 0) window.requestAnimationFrame(() => window.scrollTo(0, restoreY));
    const onScroll = () => updateQuoteCatalogueScroll(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (categories.length > 0) return undefined;
    const c = new AbortController();
    fetchQuoteCategories(c.signal)
      .then((cats) => { if (!c.signal.aborted) { setCategories(cats); setError(null); } })
      .catch((err: unknown) => { if (!c.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load categories.'); });
    return () => c.abort();
  }, [categories.length, reloadNonce]);
  const requestKey = `${debouncedQ}|${page}`;
  useEffect(() => {
    const qs = new URLSearchParams();
    if (debouncedQ) qs.set('q', debouncedQ);
    if (debouncedQ && page > 1) qs.set('page', String(page));
    const nextUrl = qs.toString() ? `/quote/search?${qs.toString()}` : '/quote/search';
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) router.replace(nextUrl, { scroll: false });
    if (!debouncedQ) return undefined;
    const c = new AbortController();
    fetchQuoteProducts({ q: debouncedQ, sort: 'name_asc', limit: SEARCH_PAGE_SIZE, offset: (page - 1) * SEARCH_PAGE_SIZE }, c.signal)
      .then((res) => {
        if (c.signal.aborted) return;
        setProducts(res.items); setTotal(res.total); setError(null); setSettledKey(requestKey);
        saveQuoteCatalogueSnapshot({ url: nextUrl, requestKey: `search:${requestKey}`, categories: categoriesRef.current, brands: [], products: res.items, facets: [], total: res.total, scrollY: window.scrollY });
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to search products.'); setSettledKey(requestKey);
      });
    return () => c.abort();
  }, [debouncedQ, page, requestKey, reloadNonce, router]);
  const handleClose = useCallback(() => { router.push(consumeSearchReturnTarget()); }, [router]);
  usePullDownBack(containerRef, handleClose, true);
  const basketQtyForProduct = (productId: string) => basket.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);
  const loading = Boolean(debouncedQ) && settledKey !== requestKey;
  const iconBtnCls = 'sd-compact flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--brand-surface-subtle)]';
  const clearSearch = () => { setQuery(''); setPage(1); inputRef.current?.focus({ preventScroll: true }); };

  return (
    <div ref={containerRef} className="min-h-dvh overscroll-y-contain bg-[var(--brand-bg)] flex flex-col">
      <div className="sticky top-0 z-30 border-b border-[var(--brand-border)] bg-white px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top,0px))]">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="mx-auto flex max-w-7xl items-center gap-1.5">
          <button type="button" onClick={handleClose} aria-label="Back" className={`${iconBtnCls} text-[var(--brand-text)]`}>
            <ArrowLeftIcon className="w-5 h-5 shrink-0" />
          </button>
          <label htmlFor="quote-search-field" className="sr-only">Search products</label>
          <input
            ref={inputRef} id="quote-search-field" type="search" autoFocus enterKeyHint="search" autoComplete="off"
            value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search cameras, NVR, model, SKU..."
            className="min-h-[44px] min-w-0 flex-1 bg-transparent px-1 text-base sm:text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] focus:outline-none"
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={clearSearch} className={`${iconBtnCls} text-[var(--brand-muted)] hover:text-[var(--brand-text)]`}>
              <CloseIcon className="w-4 h-4 shrink-0" />
            </button>
          )}
          <Link href="/quote/basket" aria-label={hasCart ? `Quote Cart (${basket.totalQuantity} items)` : 'Quote Cart'} className={`${iconBtnCls} relative text-[var(--brand-text)] hover:text-[var(--brand-primary)]`}>
            <CartIcon className="w-5 h-5 shrink-0" />
            {hasCart && <span className="tabular-nums absolute right-1 top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[10px] font-semibold text-white">{basket.totalQuantity}</span>}
          </Link>
        </form>
      </div>

      <div className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-8">
        {!debouncedQ ? (
          error && categories.length === 0 ? <ErrorView message={error} onRetry={() => setReloadNonce((n) => n + 1)} /> :
          categories.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[var(--brand-muted)]">Browse Categories</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const catCls = 'sd-compact inline-flex min-h-[44px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-3.5 py-2 text-xs text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]';
                  return <button key={cat.id} type="button" onClick={() => router.push(`/quote?category=${encodeURIComponent(cat.slug)}`)} className={catCls}>{cat.name}</button>;
                })}
              </div>
            </div>
          ) : null
        ) : loading ? (
          <SkeletonPanel variant="cards" label="Searching products" />
        ) : error ? (
          <ErrorView message={error} onRetry={() => setReloadNonce((n) => n + 1)} />
        ) : products.length === 0 ? (
          <StateBanner tone="empty" message={`No products matched "${debouncedQ}".`} />
        ) : (
          <div className="space-y-3">
            <p role="status" className="text-xs font-medium text-[var(--brand-muted)] tabular-nums">{total} {total === 1 ? 'product' : 'products'}</p>
            <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
              {products.map((product) => (
                <QuoteProductCard key={product.id} product={product} inBasketQty={basketQtyForProduct(product.id)}
                  onAddToBasket={(vid) => basket.addProduct(product, vid, 1)}
                  onSetBasketQty={(vid, nextQty) => basket.setCatalogueItemQuantity(product.id, vid, nextQty)} />
              ))}
            </div>
            {total > SEARCH_PAGE_SIZE && <PaginationBar page={page} pages={Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE))} limit={SEARCH_PAGE_SIZE} total={total} itemLabel="products" onPageChange={setPage} />}
          </div>
        )}
      </div>
    </div>
  );
}
