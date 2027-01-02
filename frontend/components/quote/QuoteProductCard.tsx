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

/** Clean, compact product card with light typography and live cart stepper. */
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
    <article
      className={[
        'group relative flex h-full flex-col justify-between overflow-hidden rounded-xl border',
        'border-[var(--brand-border)] bg-white transition-colors hover:border-[var(--brand-border-strong)]',
        'focus-within:ring-2 focus-within:ring-[var(--brand-focus)] max-[359px]:flex-row',
      ].join(' ')}
    >
      <div className="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden border-b border-[var(--brand-border-subtle)] bg-slate-50/75 max-[359px]:aspect-auto max-[359px]:w-24 max-[359px]:border-b-0 max-[359px]:border-r">
        <QuoteProductThumb
          src={primaryImage?.url}
          alt={primaryImage?.altText || product.name}
          className="h-full w-full object-contain p-3 transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-2.5 sm:p-3">
        <div className="min-w-0 space-y-0.5">
          {metaLine && <p className="truncate text-[11px] font-normal text-[var(--brand-muted)]">{metaLine}</p>}
          <h3 className="min-h-[2.125rem] line-clamp-2 break-words text-xs sm:text-[13px] font-medium leading-snug text-[var(--brand-text)] group-hover:text-[var(--brand-primary)]">
            <Link href={`/quote/${product.slug}`} className="after:absolute after:inset-0 focus:outline-none focus:underline">
              {product.name}
            </Link>
          </h3>
          {product.model && !product.name.includes(product.model) && (
            <p className="truncate font-mono text-[11px] text-[var(--brand-muted)]">{product.model}</p>
          )}
        </div>

        <div className="relative z-10 pt-0.5">
          {hasVariants ? (
            <Link
              href={`/quote/${product.slug}`}
              className={[
                'flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border lg:min-h-[38px]',
                'border-[var(--brand-border-strong)] bg-[var(--brand-surface-subtle)] px-2.5 py-1.5 text-xs font-medium',
                'text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] hover:text-[var(--brand-primary)]',
              ].join(' ')}
            >
              Options ({product.variants.length})
            </Link>
          ) : inBasketQty > 0 ? (
            <div className="flex min-h-[44px] items-center justify-between rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-xs font-medium text-[var(--brand-primary)] lg:min-h-[38px]">
              <button
                type="button"
                onClick={() => onSetBasketQty(defaultVariantId, inBasketQty - 1)}
                aria-label={`Decrease required quantity for ${product.name}`}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-lg hover:bg-[var(--brand-primary)]/15 lg:min-h-[38px] lg:min-w-[38px]"
              >
                -
              </button>
              <span className="tabular-nums px-1" aria-label={`${inBasketQty} in quote cart`}>
                {inBasketQty}<span className="hidden sm:inline"> in Quote Cart</span>
              </span>
              <button
                type="button"
                onClick={() => onAddToBasket(defaultVariantId)}
                aria-label={`Increase required quantity for ${product.name}`}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-lg hover:bg-[var(--brand-primary)]/15 lg:min-h-[38px] lg:min-w-[38px]"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToBasket(defaultVariantId)}
              className={[
                'flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border lg:min-h-[38px]',
                'border-[var(--brand-primary)]/40 bg-[var(--brand-primary-light)] px-2.5 py-1.5 text-xs font-medium',
                'text-[var(--brand-primary)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white',
              ].join(' ')}
            >
              Add to Quote Cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
