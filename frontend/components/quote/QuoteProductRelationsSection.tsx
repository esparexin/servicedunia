'use client';

import type { PublicQuoteProductDto, PublicQuoteRecommendationItem } from '@servicedunia/contracts';
import { QuoteProductGrid, type QuoteBasket } from './QuoteProductGrid';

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
  basket: QuoteBasket;
}

export function QuoteProductRelationsSection({ headingId, title, products, basket }: QuoteProductRelationsSectionProps) {
  if (!products.length) return null;
  return (

    </section>
  );
}
