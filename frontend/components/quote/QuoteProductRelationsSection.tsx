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

/** Renders Recommended or Related quote products using unified e-commerce ProductCard tiles. */
export function QuoteProductRelationsSection({
  headingId, title, products, getBasketQty, onAddProduct, onSetBasketQty,
}: QuoteProductRelationsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="border-t border-[var(--brand-border)] pt-5 space-y-3">
      <h2 id={headingId} className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {products.map((product) => (
          <QuoteProductCard
            key={product.id}
            product={product}
            inBasketQty={getBasketQty(product.id)}
            onAddToBasket={(variantId) => onAddProduct(product, variantId)}
            onSetBasketQty={(variantId, nextQty) => onSetBasketQty(product.id, variantId, nextQty)}
          />
        ))}
      </div>
    </section>
  );
}
