import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';

export function RelatedServicesSection({ services, city }: { services: ServiceDto[]; city: string }) {
  if (services.length === 0) return null;

  return (
    <section className="border-t border-[var(--brand-border)] pt-5 space-y-2.5">
      <h2 className="text-lg font-bold text-[var(--brand-text)]">Related Services in {city}</h2>
      <ul className="space-y-1.5 text-sm">
        {services.map((svc) => {
          const catSlug = typeof svc.category === 'object' ? svc.category.slug : 'services';
          return (
            <li key={svc._id}>
              <Link href={`/services/${catSlug}/${svc.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                {svc.title} →
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
