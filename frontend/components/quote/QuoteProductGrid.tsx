import type { PublicQuoteProductDto, StoreTemplate } from '@servicedunia/contracts';
import type { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { QuoteProductCard } from './QuoteProductCard';
import { StoreRail } from './StoreRail';

export type QuoteBasket = ReturnType<typeof useQuoteBasket>;
interface Props {
  products: PublicQuoteProductDto[];
  basket?: QuoteBasket;
  template?: StoreTemplate;
  label?: string;
}

export function QuoteProductGrid({ products, basket, template, label }: Props) {
  const counts = new Map<string, number>();
  for (const item of basket?.items || []) {
    if (item.productId) counts.set(item.productId, (counts.get(item.productId) || 0) + item.quantity);
  }
  const cards = products.map(product => (
    <QuoteProductCard key={product.id} product={product} carouselSlide={template === 'rail'}
      showSpecs={template === 'specs'} inBasketQty={counts.get(product.id) || 0}
      onAddToBasket={variant => basket?.addProduct(product, variant, 1)}
      onSetBasketQty={(variant, qty) => basket?.setCatalogueItemQuantity(product.id, variant, qty)} />
  ));
  if (template === 'rail' && products.length > 1) return <StoreRail label={label || 'Products'}>{cards}</StoreRail>;
  return (
    <div className="@container">
      <div className={`grid grid-cols-1 @min-[330px]:grid-cols-2 @min-[560px]:grid-cols-3 @min-[790px]:grid-cols-4
        ${template === 'compact' ? 'gap-2 @min-[925px]:grid-cols-5 @min-[1110px]:grid-cols-6' : 'gap-3 @min-[1050px]:grid-cols-5 @min-[1320px]:grid-cols-6'}`}>
        {cards}
      </div>
    </div>
  );
}
