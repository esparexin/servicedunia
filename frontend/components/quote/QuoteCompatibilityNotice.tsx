'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  evaluateQuoteCctvCompatibility,
  type CctvCompatibilityInputItem,
  type PublicQuoteProductDto,
} from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { fetchQuoteProductBySlug } from '@/lib/quote-api';

const LEVEL_STYLES: Record<'ok' | 'info' | 'warning', string> = {
  ok: 'border-[var(--brand-green)]/35 bg-[var(--brand-green)]/5 text-[var(--brand-text)]',
  info: 'border-[var(--brand-border)] bg-white text-[var(--brand-text)]',
  warning: 'border-amber-300 bg-amber-50/70 text-[var(--brand-text)]',
};

/** Live CCTV compatibility and installation-accessory guidance inside Quote Cart review. */
export function QuoteCompatibilityNotice({ items }: { items: QuoteBasketItem[] }) {
  const slugsKey = useMemo(
    () => Array.from(new Set(items.filter((i) => i.itemType === 'catalogue' && i.productSlug !== 'unlisted').map((i) => i.productSlug))).sort().join('|'),
    [items],
  );
  const [productsBySlug, setProductsBySlug] = useState<Record<string, PublicQuoteProductDto>>({});
  const attemptedSlugsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!slugsKey) return undefined;
    const missing = slugsKey.split('|').filter((slug) => !attemptedSlugsRef.current.has(slug));
    if (missing.length === 0) return undefined;
    const c = new AbortController();
    Promise.allSettled(missing.map((slug) => fetchQuoteProductBySlug(slug, c.signal))).then((results) => {
      if (c.signal.aborted) return;
      missing.forEach((slug) => attemptedSlugsRef.current.add(slug));
      const loaded: Record<string, PublicQuoteProductDto> = {};
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value) loaded[missing[idx]] = res.value;
      });
      if (Object.keys(loaded).length > 0) {
        setProductsBySlug((prev) => ({ ...prev, ...loaded }));
      }
    });
    return () => c.abort();
  }, [slugsKey]);

  const summary = useMemo(() => {
    const inputs: CctvCompatibilityInputItem[] = items
      .filter((i) => i.itemType === 'catalogue')
      .map((item) => {
        const prod = productsBySlug[item.productSlug];
        return {
          name: item.productName,
          quantity: item.quantity,
          categorySlugs: prod?.categories.map((c) => c.slug) || [],
          specifications: prod?.specifications || null,
          productRole: prod?.productRole,
        };
      });
    return evaluateQuoteCctvCompatibility(inputs);
  }, [items, productsBySlug]);

  if (!summary.hasCctvItems || summary.checks.length === 0) return null;

  return (
    <section
      aria-labelledby="quote-cctv-compat-heading"
      className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-bg)] p-3 sm:p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="quote-cctv-compat-heading" className="text-xs sm:text-sm font-bold text-[var(--brand-text)]">
          CCTV Compatibility &amp; Installation Checklist
        </h2>
        <Link href="/services/cctv-service" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">
          CCTV Installation &amp; Service →
        </Link>
      </div>
      <ul className="space-y-2">
        {summary.checks.map((chk) => (
          <li key={chk.id} className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${LEVEL_STYLES[chk.level]}`}>
            <p className="font-semibold text-[var(--brand-text)]">{chk.title}</p>
            <p className="text-[var(--brand-muted)] mt-0.5">
              {chk.detail}{' '}
              {chk.suggestedCategorySlug && (
                <Link href={`/quote?category=${chk.suggestedCategorySlug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                  Browse options →
                </Link>
              )}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-[var(--brand-muted)]">
        Recommendations reflect product specifications in your cart. Final cable lengths, compatibility, pricing, and installation scope are confirmed with the seller.
      </p>
    </section>
  );
}
