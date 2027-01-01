'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { CloseIcon, SearchIcon } from '@/components/ui/Icons';

/** Mobile-only header search bar synced with /quote?q=... via centralized debounce. */
export function QuoteHeaderSearch() {
  const inputId = useId();
  const router = useRouter();
  const pathname = usePathname() || '/quote';
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const [draft, setDraft] = useState<string | null>(null);
  const effectiveValue = draft !== null ? draft : urlQuery;
  const debouncedDraft = useDebouncedValue(draft);

  useEffect(() => {
    const reset = () => setDraft(null);
    window.addEventListener('sd-quote-search-reset', reset);
    return () => window.removeEventListener('sd-quote-search-reset', reset);
  }, []);

  useEffect(() => {
    if (debouncedDraft === null || pathname !== '/quote') return;
    const nextTrimmed = debouncedDraft.trim();
    if (nextTrimmed === urlQuery.trim()) return;
    const next = new URLSearchParams(searchParams.toString());
    if (nextTrimmed) next.set('q', nextTrimmed);
    else next.delete('q');
    next.delete('page');
    const qs = next.toString();
    router.replace(qs ? `/quote?${qs}` : '/quote', { scroll: false });
  }, [debouncedDraft, pathname, router, searchParams, urlQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = effectiveValue.trim();
    router.push(q ? `/quote?q=${encodeURIComponent(q)}` : '/quote?view=all');
  };

  return (
    <search className="w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <label htmlFor={inputId} className="sr-only">Search products</label>
        <SearchIcon className="pointer-events-none absolute left-3 h-4 w-4 shrink-0 text-[var(--brand-muted)]" />
        <input
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={effectiveValue}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search products..."
          className="min-h-[42px] w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] pl-9 pr-10 text-base sm:text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] transition-colors focus:border-[var(--brand-primary)] focus:bg-white focus:outline-none"
        />
        {effectiveValue && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setDraft('');
              if (pathname === '/quote') {
                const next = new URLSearchParams(searchParams.toString());
                next.delete('q');
                next.delete('page');
                const qs = next.toString();
                router.replace(qs ? `/quote?${qs}` : '/quote', { scroll: false });
              }
            }}
            className="sd-compact absolute right-0.5 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md text-[var(--brand-muted)] hover:text-[var(--brand-text)]"
          >
            <CloseIcon className="w-4 h-4 shrink-0" />
          </button>
        )}
      </form>
    </search>
  );
}
