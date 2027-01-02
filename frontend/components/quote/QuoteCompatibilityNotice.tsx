'use client';

import Link from 'next/link';
import type { PublicQuoteProductDto } from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { useQuoteCompatibility } from '@/hooks/useQuoteCompatibility';
import { Button } from '@/components/ui/Button';

const LEVEL_STYLES: Record<'ok' | 'info' | 'warning', string> = {
  ok: 'border-[var(--brand-green)]/35 bg-[var(--brand-green)]/5 text-[var(--brand-text)]',
  info: 'border-[var(--brand-border)] bg-white text-[var(--brand-text)]',
  warning: 'border-amber-300 bg-amber-50/70 text-[var(--brand-text)]',
};

interface QuoteCompatibilityNoticeProps {
  items: QuoteBasketItem[];
  onAddProduct?: (product: PublicQuoteProductDto, variantId: string | null, qty: number) => void;
}

/** Live compatibility and recommended-accessory guidance inside Quote Cart review. */
export function QuoteCompatibilityNotice({ items, onAddProduct }: QuoteCompatibilityNoticeProps) {
  const { mode, findings, candidatesByCat } = useQuoteCompatibility(items);
  const inCartProductIds = new Set(items.filter((i) => i.productId).map((i) => i.productId!));

  if (mode === 'error') {
    return (
      <section aria-live="polite" className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-bg)] p-3 text-xs text-[var(--brand-muted)]">
        Smart compatibility checks are temporarily unavailable. You can still review items and submit your quotation request.
      </section>
    );
  }
  if (findings.length === 0) return null;

  return (
    <section
      aria-labelledby="quote-cctv-compat-heading"
      className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-bg)] p-3 sm:p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="quote-cctv-compat-heading" className="text-xs sm:text-sm font-bold text-[var(--brand-text)]">
          Smart Compatibility &amp; Accessory Checklist
        </h2>
        <Link href="/services/cctv-service" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">
          CCTV Installation &amp; Service &rarr;
        </Link>
      </div>
      <ul className="space-y-2">
        {findings.map((chk) => {
          const candidates = chk.suggestedCategorySlug ? candidatesByCat[chk.suggestedCategorySlug] || [] : [];
          const recQty = Math.max(1, chk.recommendedQuantity || 1);
          return (
            <li key={chk.id} className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${LEVEL_STYLES[chk.level]}`}>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="font-semibold text-[var(--brand-text)]">{chk.title}</p>
                {chk.requirement !== 'warning' && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--brand-muted)]">
                    {chk.requirement}
                  </span>
                )}
              </div>
              <p className="text-[var(--brand-muted)] mt-0.5">
                {chk.detail}{' '}
                {chk.suggestedCategorySlug && (
                  <Link href={`/quote/category/${chk.suggestedCategorySlug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                    Browse category &rarr;
                  </Link>
                )}
              </p>
              {onAddProduct && candidates.length > 0 && chk.level !== 'ok' && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {candidates.map((prod) => {
                    const alreadyInCart = inCartProductIds.has(prod.id);
                    const vid = prod.variants[0]?.id || null;
                    return (
                      <Button
                        key={prod.id}
                        type="button"
                        size="sm"
                        variant={alreadyInCart ? 'ghost' : 'outline'}
                        disabled={alreadyInCart}
                        onClick={() => !alreadyInCart && onAddProduct(prod, vid, recQty)}
                      >
                        {alreadyInCart ? `In Cart: ${prod.name}` : `+ Add ${recQty}x ${prod.name}`}
                      </Button>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-[var(--brand-muted)]">
        Recommendations reflect configured compatibility rules and product specs in your cart. Manually chosen quantities are never modified automatically.
      </p>
    </section>
  );
}
