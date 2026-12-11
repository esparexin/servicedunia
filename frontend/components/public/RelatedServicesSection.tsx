import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';

export function RelatedServicesSection({ services, city }: { services: ServiceDto[]; city: string }) {
  if (services.length === 0) return null;

  return (
    <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
      <h2 className="text-lg font-bold text-[var(--brand-text)]">Related Services in {city}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
        {services.map((svc) => {
          const catSlug = typeof svc.category === 'object' ? svc.category.slug : 'services';
          return (
            <Link
              key={svc._id}
              href={`/services/${catSlug}/${svc.slug}`}
              className="min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)] hover:border-[var(--brand-primary)] font-semibold text-[var(--brand-primary)]"
            >
              <span>{svc.title}</span>
              <span aria-hidden="true">→</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
