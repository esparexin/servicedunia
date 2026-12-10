import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';

export function ServiceCardGrid({
  services,
  fallbackCategorySlug,
}: {
  services: ServiceDto[];
  fallbackCategorySlug?: string;
}) {
  if (services.length === 0) {
    return (
      <p className="text-center text-[var(--brand-muted)] py-8 text-sm">
        No services listed yet. Contact us on WhatsApp for a free diagnosis.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {services.map((svc) => {
        const cat = typeof svc.category === 'object' ? svc.category : null;
        const catSlug = fallbackCategorySlug || cat?.slug || 'services';

        return (
          <Link
            key={svc._id}
            href={`/services/${catSlug}/${svc.slug}`}
            className="card-glow border border-[var(--brand-border)] rounded-xl p-5 flex flex-col gap-2 group"
          >
            <span className="text-xs font-medium text-[var(--brand-green)]">
              {cat?.name || 'Service'}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] transition-colors leading-snug line-clamp-2">
              {svc.title}
            </h3>
            <p className="text-[var(--brand-muted)] text-sm leading-relaxed line-clamp-2">
              {svc.shortDescription}
            </p>
            <div className="mt-auto pt-3 flex items-center justify-between text-sm">
              <span className="text-[var(--brand-text)] font-bold">
                {svc.price || 'Free Diagnosis'}
              </span>
              <span className="text-[var(--brand-primary)] font-semibold group-hover:underline">
                View details →
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
