'use client';

import type { PublicQuoteProductDto, PublicQuoteRecommendationItem } from '@servicedunia/contracts';
import { QuoteProductCard } from './QuoteProductCard';

const RECOMMENDED_REL_TYPES = new Set<PublicQuoteRecommendationItem['relationshipType']>([
  'recommended_upgrade',
  'compatible',
]);

/** Splits verified catalogue recommendations and category alternatives without duplicates. */
export function partitionQuoteRecommendations(
  product: PublicQuoteProductDto | null,
  recs: PublicQuoteRecommendationItem[],
  categoryPeers: PublicQuoteProductDto[],
) {
  if (!product) return { recommendedProducts: [] as PublicQuoteProductDto[], relatedProducts: [] as PublicQuoteProductDto[] };
  const seen = new Set<string>([product.id]);
  const recommendedProducts: PublicQuoteProductDto[] = [];
  for (const r of recs) {
    if (RECOMMENDED_REL_TYPES.has(r.relationshipType) && !seen.has(r.product.id)) {
      seen.add(r.product.id);
      recommendedProducts.push(r.product);
    }
  }
  for (const p of categoryPeers) {
    if (!seen.has(p.id) && recommendedProducts.length < 4) {
      seen.add(p.id);
      recommendedProducts.push(p);
    }
  }
  const relatedProducts: PublicQuoteProductDto[] = [];
  for (const r of recs) {
    if (!RECOMMENDED_REL_TYPES.has(r.relationshipType) && !seen.has(r.product.id)) {
      seen.add(r.product.id);
      relatedProducts.push(r.product);
    }
  }
  return { recommendedProducts, relatedProducts };
}

interface QuoteProductRelationsSectionProps {
  headingId: string;
  title: string;
  products: PublicQuoteProductDto[];
  getBasketQty: (productId: string) => number;
  onAddProduct: (product: PublicQuoteProductDto, variantId: string | null) => void;
  onSetBasketQty: (productId: string, variantId: string | null, qty: number) => void;
}

/** Renders Recommended or Related quote products as a mobile swipe carousel and tablet/desktop grid. */
export function QuoteProductRelationsSection({
  headingId, title, products, getBasketQty, onAddProduct, onSetBasketQty,
}: QuoteProductRelationsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="border-t border-[var(--brand-border)] pt-4 sm:pt-5 space-y-2.5 sm:space-y-3">
      <h2 id={headingId} className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
        {title}
      </h2>
      <div
        data-gesture-ignore="true"
        data-gesture-allow-y="true"
        className={[
          'flex items-stretch gap-2.5 overflow-x-auto snap-x snap-mandatory overscroll-x-contain pb-1',
          '[touch-action:pan-x_pan-y] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          'sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-4',
        ].join(' ')}
      >
        {products.map((product) => (
          <div key={product.id} className="w-[62%] min-w-[168px] max-w-[208px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none">
            <QuoteProductCard
              product={product}
              carouselSlide
              inBasketQty={getBasketQty(product.id)}
              onAddToBasket={(variantId) => onAddProduct(product, variantId)}
              onSetBasketQty={(variantId, nextQty) => onSetBasketQty(product.id, variantId, nextQty)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
