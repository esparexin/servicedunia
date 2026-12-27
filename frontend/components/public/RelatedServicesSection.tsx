import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';

export function RelatedServicesSection({ services, city }: { services: ServiceDto[]; city: string }) {
  if (services.length === 0) return null;

  return (
    <section className="border-t border-[var(--brand-border)] pt-6 space-y-2">
      <h2 className="text-lg sm:text-xl font-bold text-[var(--brand-text)]">Related Services in {city}</h2>
      <ul className="divide-y divide-[var(--brand-border)]">
        {services.map((svc) => {
          const catSlug = typeof svc.category === 'object' ? svc.category.slug : 'services';
          return (
            <li key={svc._id}>
              <Link
                href={`/services/${catSlug}/${svc.slug}`}
                className="group min-h-[44px] py-3 flex items-baseline justify-between gap-3 text-sm sm:text-base font-semibold text-[var(--brand-text)] hover:text-[var(--brand-primary)] transition-colors"
              >
                <span className="group-hover:underline underline-offset-4">{svc.title}</span>
                <span aria-hidden="true" className="text-[var(--brand-primary)] shrink-0">→</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
