'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { QUOTE_PRICING_DISCLOSURES, resolveBusinessSettings } from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { SiteSettings } from '@/lib/api';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { CloseIcon, SearchIcon } from '@/components/ui/Icons';
import { ModalDialog } from '@/components/ui/ModalDialog';

/** Mobile-only sticky header search bar matching SmartQuote Row 2 placement. */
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

/** Secondary Shop Details & Disclosures modal drawer opened from mobile header menu button. */
export function QuoteMenuDrawer({
  open,
  settings,
  onClose,
}: {
  open: boolean;
  settings?: SiteSettings;
  onClose: () => void;
}) {
  const biz = resolveBusinessSettings(settings);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `${biz.brandName} Quote Store`, url: window.location.href });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Cancelled native share sheet
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Store Details">
      <div className="space-y-4 text-sm">
        <div className="border-b border-[var(--brand-border)] pb-3 space-y-1.5">
          <BrandLogo settings={settings} variant="header" size="sm" alt={biz.brandName} />
          <p className="text-xs text-[var(--brand-muted)]">
            {biz.address.street}, {biz.address.city}, {biz.address.district}
          </p>
          <p className="text-xs font-medium text-[var(--brand-primary)]">
            Official quotations replied within 24 hours
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Link href="/" onClick={onClose} className="sd-compact inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]">
            Return to {biz.brandName} Home
          </Link>
          <button type="button" onClick={() => void handleShare()} className="sd-compact inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--brand-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--brand-text)]">
            {copied ? 'Link Copied' : 'Share Storefront'}
          </button>
        </div>

        <details className="border-t border-[var(--brand-border)] pt-3 text-xs text-[var(--brand-muted)]">
          <summary className="cursor-pointer select-none font-semibold text-[var(--brand-text)]">Pricing &amp; Quotation Policy</summary>
          <p className="mt-2 leading-relaxed">{QUOTE_PRICING_DISCLOSURES.PRIMARY}</p>
        </details>
      </div>
    </ModalDialog>
  );
}
