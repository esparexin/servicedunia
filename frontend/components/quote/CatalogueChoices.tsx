import { type StoreSection } from '@servicedunia/contracts';
import Link from 'next/link';
import { GridIcon } from '@/components/ui/Icons';
import { QuoteBrandLogo } from './QuoteBrandLogo';
import { QuoteProductThumb } from './QuoteProductThumb';

interface Props {
  categories?: StoreSection['categories'];
  brands?: StoreSection['brands'];
  onSelect?: (slug: string) => void;
}

export function CatalogueChoices({ categories, brands, onSelect }: Props) {
  const common = 'flex items-center min-w-0 gap-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-left text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]';
  return (
    <div className="@container">
      <div className={brands ? 'flex snap-x gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]' :
        'grid grid-cols-1 gap-3 @min-[330px]:grid-cols-2 @min-[580px]:grid-cols-3 @min-[820px]:grid-cols-4'}>
        {(categories || brands || []).map((item, index) => {
          const category = categories?.[index];
          const className = brands ? common + ' min-h-16 min-w-36 shrink-0 snap-start justify-center' : common;
          const body = category ? (
            <>
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[var(--brand-primary-light)] text-[var(--brand-primary)]">
                {category.imageUrl ? <QuoteProductThumb src={category.imageUrl} alt={category.imageAlt || item.name} className="size-full object-contain p-1" /> :
                  <GridIcon className="size-5" />}
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm font-semibold leading-tight">{item.name}</span>
                {typeof category.productCount === 'number' && <span className="text-xs tabular-nums text-[var(--brand-muted)]">
                  {category.productCount} {category.productCount === 1 ? 'product' : 'products'}
                </span>}
              </span>
            </>
          ) : <QuoteBrandLogo slug={item.slug} name={item.name} />;
          return onSelect ? (
            <button className={className} key={item.id} type="button" onClick={() => onSelect(item.slug)}>{body}</button>
          ) : (
            <Link key={item.id} className={className} href={brands ? '/quote?brand=' + encodeURIComponent(item.slug) : '/quote/category/' + item.slug}>
              {body}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
