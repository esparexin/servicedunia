'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { buildQuoteCatalogueUrl } from '@/lib/quote-api';
import { saveSearchReturnTarget } from '@/lib/quote-catalogue-state';

/** Shared header search controller for desktop inline search and mobile `/quote/search`. */
export function useQuoteHeaderSearch() {
  const router = useRouter();
  const pathname = usePathname() || '/quote';
  const searchParams = useSearchParams();
  const routeQ = searchParams.get('q') || '';

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<{ value: string; synced?: boolean } | null>(null);
  const [prevRouteQ, setPrevRouteQ] = useState(routeQ);

  const query = draft ? draft.value : routeQ;
  const debouncedQuery = useDebouncedValue(query);
  const effectiveQ = debouncedQuery.trim();

  if (prevRouteQ !== routeQ) {
    setPrevRouteQ(routeQ);
    if (draft && !draft.synced && draft.value.trim() !== routeQ && effectiveQ !== routeQ) setDraft(null);
  }

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const buildStorefrontUrl = useCallback(
    (nextQ: string) =>
      buildQuoteCatalogueUrl({
        viewAll: searchParams.get('view') === 'all',
        categorySlug: searchParams.get('category') || undefined,
        brandSlug: searchParams.get('brand') || undefined,
        specs: searchParams.get('specs') || undefined,
        sort: searchParams.get('sort') || undefined,
        q: nextQ,
        page: 1,
      }),
    [searchParams],
  );

  const applySearchRoute = useCallback(
    (nextQ: string, replaceOnlyOnStorefront = false) => {
      if (pathname === '/quote') {
        router.replace(buildStorefrontUrl(nextQ), { scroll: false });
      } else if (!replaceOnlyOnStorefront && nextQ) {
        router.push(buildQuoteCatalogueUrl({ q: nextQ }));
      }
    },
    [pathname, router, buildStorefrontUrl],
  );

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const mq = window.matchMedia('(min-width: 768px)');
    const onViewportChange = () => { if (!mq.matches) setIsOpen(false); };
    document.addEventListener('pointerdown', onPointerDown);
    mq.addEventListener('change', onViewportChange);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', onPointerDown);
      mq.removeEventListener('change', onViewportChange);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !draft || draft.synced || effectiveQ === routeQ.trim()) return;
    applySearchRoute(effectiveQ);
  }, [isOpen, draft, effectiveQ, routeQ, applySearchRoute]);

  const openSearch = useCallback(() => setIsOpen(true), []);

  const closeSearch = useCallback((restoreFocus = true) => {
    setIsOpen(false);
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  }, []);

  const setQuery = useCallback(
    (next: string) => {
      if (!next.trim() && routeQ && pathname === '/quote') {
        setDraft({ value: '', synced: true });
        applySearchRoute('', true);
      } else {
        setDraft({ value: next });
      }
    },
    [routeQ, pathname, applySearchRoute],
  );

  const clearQuery = useCallback(() => {
    setQuery('');
    window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, [setQuery]);

  const submitSearch = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      const nextQ = query.trim();
      setDraft({ value: nextQ, synced: true });
      applySearchRoute(nextQ);
    },
    [query, applySearchRoute],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Escape') { event.preventDefault(); closeSearch(true); }
    },
    [closeSearch],
  );

  const openMobileSearch = useCallback(() => {
    const qs = searchParams.toString();
    saveSearchReturnTarget(qs ? `${pathname}?${qs}` : pathname, typeof window !== 'undefined' ? window.scrollY : 0);
    const curQ = routeQ.trim();
    router.push(curQ ? `/quote/search?q=${encodeURIComponent(curQ)}` : '/quote/search');
  }, [pathname, routeQ, router, searchParams]);

  return {
    isOpen,
    query,
    hasActiveQuery: Boolean(routeQ.trim()),
    containerRef,
    inputRef,
    triggerRef,
    openSearch,
    closeSearch,
    setQuery,
    clearQuery,
    submitSearch,
    handleKeyDown,
    openMobileSearch,
  };
}
