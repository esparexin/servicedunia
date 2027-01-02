'use client';

import Link from 'next/link';
import { formatProductSpecifications, type PublicQuoteProductDto } from '@servicedunia/contracts';
import { QuoteProductThumb } from './QuoteProductThumb';

interface QuoteProductCardProps {
  product: PublicQuoteProductDto;
  inBasketQty: number;
  onAddToBasket: (variantId: string | null) => void;
  onSetBasketQty: (variantId: string | null, nextQty: number) => void;
  showSpecs?: boolean;
  carouselSlide?: boolean;
}

/** Clean, aligned product card using centralized tokens and live quote cart stepper. */
export function QuoteProductCard({
  product,
  inBasketQty,
  onAddToBasket,
  onSetBasketQty,
  showSpecs,
  carouselSlide = false,
}: QuoteProductCardProps) {
  const defaultVariantId = product.variants[0]?.id || null;
  const hasVariants = product.variants.length > 1;
  const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0] || null;
  const metaLine = [product.brand?.name, product.categories[0]?.name].filter(Boolean).join(' · ');
  const showModel = Boolean(product.model && !product.name.includes(product.model));

  return (
    <article
      className={[
        'group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border',
        'border-[var(--brand-border)] bg-[var(--brand-surface)] transition-[border-color,box-shadow]',
        'hover:border-[var(--brand-secondary)] hover:shadow-[var(--shadow-card)]',
        `focus-within:ring-2 focus-within:ring-[var(--brand-focus)] ${carouselSlide ? '' : 'max-[359px]:flex-row'}`,
      ].join(' ')}
    >
      <div
        className={[
          'relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden',
          'border-b border-[var(--brand-border-subtle)] bg-[var(--brand-surface-subtle)]',
          carouselSlide ? '' : 'max-[359px]:aspect-auto max-[359px]:w-24 max-[359px]:border-b-0 max-[359px]:border-r',
        ].join(' ')}
      >
        <QuoteProductThumb
          src={primaryImage?.url}
          alt={primaryImage?.altText || product.name}
          className="h-full w-full object-contain p-3 transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-3 sm:p-3.5">
        <div className="min-w-0 space-y-1">
          {metaLine && (
            <p className="truncate text-[11px] font-medium leading-tight text-[var(--brand-muted)]">
              {metaLine}
            </p>
          )}
          <h3 className="min-h-[2.45rem] line-clamp-2 break-words text-[13px] sm:text-sm font-semibold leading-snug text-[var(--brand-text)] group-hover:text-[var(--brand-primary)]">
            <Link href={`/quote/${product.slug}`} className="after:absolute after:inset-0 focus:outline-none focus:underline">
              {product.name}
            </Link>
          </h3>
          {showSpecs && formatProductSpecifications(product.specifications, product.specMetadata).slice(0, 3).map(row => (
            <p key={row.key} className="truncate text-xs text-[var(--brand-muted)]" title={row.value}>
              {row.label} · <strong>{row.value}</strong>
            </p>
          ))}
          {showModel && (
            <p className="truncate font-mono text-[11px] leading-tight text-[var(--brand-muted)]">{product.model}</p>
          )}
        </div>

        <div className="relative z-10 pt-0.5">
          {hasVariants ? (
            <Link
              href={`/quote/${product.slug}`}
              className={[
                'flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border lg:min-h-[38px]',
                'border-[var(--brand-border-strong)] bg-[var(--brand-surface-subtle)] px-2.5 py-1.5 text-xs font-semibold',
                'text-[var(--brand-text)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] hover:text-[var(--brand-primary)]',
              ].join(' ')}
            >
              Options ({product.variants.length})
            </Link>
          ) : inBasketQty > 0 ? (
            <div className="flex min-h-[44px] items-center justify-between rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-xs font-semibold text-[var(--brand-primary)] lg:min-h-[38px]">
              <button
                type="button"
                onClick={() => onSetBasketQty(defaultVariantId, inBasketQty - 1)}
                aria-label={`Decrease required quantity for ${product.name}`}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-l-lg hover:bg-[var(--brand-primary)]/15 lg:min-h-[38px] lg:min-w-[38px]"
              >
                -
              </button>
              <span className="min-w-0 truncate tabular-nums px-1" aria-label={`${inBasketQty} in quote cart`}>
                {inBasketQty}<span className="hidden sm:inline"> in Quote Cart</span>
              </span>
              <button
                type="button"
                onClick={() => onAddToBasket(defaultVariantId)}
                aria-label={`Increase required quantity for ${product.name}`}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-r-lg hover:bg-[var(--brand-primary)]/15 lg:min-h-[38px] lg:min-w-[38px]"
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
                'border-[var(--brand-border-strong)] bg-white px-2.5 py-1.5 text-xs font-semibold',
                'text-[var(--brand-primary)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white',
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
