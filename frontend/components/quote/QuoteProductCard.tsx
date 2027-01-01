'use client';

import Link from 'next/link';
import type { PublicQuoteProductDto } from '@servicedunia/contracts';
import { QuoteProductThumb } from './QuoteProductThumb';

interface QuoteProductCardProps {
  product: PublicQuoteProductDto;
  inBasketQty: number;
  onAddToBasket: (variantId: string | null) => void;
  onSetBasketQty: (variantId: string | null, nextQty: number) => void;
}

/** SmartQuote e-commerce product card with tinted Add to Quote CTA and live cart stepper. */
export function QuoteProductCard({
  product,
  inBasketQty,
  onAddToBasket,
  onSetBasketQty,
}: QuoteProductCardProps) {
  const defaultVariantId = product.variants[0]?.id || null;
  const hasVariants = product.variants.length > 1;
  const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0] || null;
  const metaLine = [product.brand?.name, product.categories[0]?.name].filter(Boolean).join(' · ');

  return (
    <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] transition-colors hover:border-[var(--brand-border-strong)] focus-within:ring-2 focus-within:ring-[var(--brand-focus)] max-[359px]:flex-row">
      <div className="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden border-b border-[var(--brand-border-subtle)] bg-white max-[359px]:aspect-auto max-[359px]:w-24 max-[359px]:border-b-0 max-[359px]:border-r">
        <QuoteProductThumb
          src={primaryImage?.url}
          alt={primaryImage?.altText || product.name}
          className="h-full w-full object-contain p-2.5 transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3">
        <div className="min-w-0 space-y-1">
          {metaLine && <p className="truncate text-[11px] font-medium text-[var(--brand-muted)]">{metaLine}</p>}
          <h3 className="min-h-[2.375rem] line-clamp-2 break-words text-[13px] font-semibold leading-snug text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] sm:text-sm">
            <Link href={`/quote/${product.slug}`} className="after:absolute after:inset-0 focus:outline-none focus:underline">
              {product.name}
            </Link>
          </h3>
          {product.model && !product.name.includes(product.model) && (
            <p className="truncate font-mono text-[11px] text-[var(--brand-muted)]">{product.model}</p>
          )}
          <p className="text-[11px] text-[var(--brand-muted)]">Price via official quote</p>
        </div>

        <div className="relative z-10 pt-0.5">
          {hasVariants ? (
            <Link
              href={`/quote/${product.slug}`}
              className="flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-[var(--brand-border-strong)] bg-[var(--brand-surface-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] hover:text-[var(--brand-primary)] lg:min-h-[40px]"
            >
              Options ({product.variants.length})
            </Link>
          ) : inBasketQty > 0 ? (
            <div className="flex min-h-[44px] items-center justify-between rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-xs font-semibold text-[var(--brand-primary)] lg:min-h-[40px]">
              <button
                type="button"
                onClick={() => onSetBasketQty(defaultVariantId, inBasketQty - 1)}
                aria-label={`Decrease quantity for ${product.name}`}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-lg hover:bg-[var(--brand-primary)]/15 lg:min-h-[40px] lg:min-w-[40px]"
              >
                -
              </button>
              <span className="tabular-nums px-1" aria-label={`${inBasketQty} in cart`}>
                {inBasketQty}<span className="hidden sm:inline"> in Cart</span>
              </span>
              <button
                type="button"
                onClick={() => onAddToBasket(defaultVariantId)}
                aria-label={`Increase quantity for ${product.name}`}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-lg hover:bg-[var(--brand-primary)]/15 lg:min-h-[40px] lg:min-w-[40px]"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToBasket(defaultVariantId)}
              className="flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-[var(--brand-primary)]/40 bg-[var(--brand-primary-light)] px-2.5 py-1.5 text-xs font-semibold text-[var(--brand-primary)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white lg:min-h-[40px]"
            >
              Add to Quote
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
