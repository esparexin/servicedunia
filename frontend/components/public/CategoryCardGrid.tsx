import Link from 'next/link';
import type { Category } from '@/lib/api';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { StateBanner } from '@/components/ui/StateBanner';
import { CardMediaThumb } from '@/components/public/CardMediaThumb';

export function CategoryCardGrid({
  categories,
  headingLevel = 'h2',
  emptyMessage = 'No service categories published yet.',
  unavailable = false,
}: {
  categories: Category[];
  headingLevel?: 'h2' | 'h3';
  emptyMessage?: string;
  unavailable?: boolean;
}) {
  if (categories.length === 0) {
    if (unavailable) {
      return (
        <StateBanner
          tone="warning"
          message={emptyMessage}
          submessage="సర్వీసుల వివరాలు తాత్కాలికంగా అప్‌డేట్ అవుతున్నాయి. సహాయం కోసం WhatsApp లో మెసేజ్ చేయండి."
        />
      );
    }
    return <p className="text-center text-[var(--brand-muted)] py-8 text-sm">{emptyMessage}</p>;
  }

  const Heading = headingLevel;
  const city = resolveBusinessSettings().address.city;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
      {categories.map((cat) => (
        <Link
          key={cat._id}
          href={`/services/${cat.slug}`}
          className="card-glow group min-w-0 border border-[var(--brand-border)] rounded-xl p-3.5 sm:p-5 flex flex-col gap-2"
        >
          <CardMediaThumb
            images={cat.images}
            fallbackAlt={`${cat.name} at ServiceDunia ${city}`}
            sizes="(max-width: 1024px) 50vw, 280px"
          />
          <Heading className="text-sm sm:text-lg font-bold text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] transition-colors leading-tight">
            {cat.name}
          </Heading>
          <p className="text-[var(--brand-muted)] text-xs sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-3">
            {cat.description}
          </p>
        </Link>
      ))}
    </div>
  );
}
