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
      <p className="text-center text-slate-600 py-8 text-sm font-medium">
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
            className="card-glow border border-slate-200 rounded-xl p-5 flex flex-col gap-2.5 group"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-[#2E6F00]">
              {cat?.name || 'Service'}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors leading-snug line-clamp-2">
              {svc.title}
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed line-clamp-2">
              {svc.shortDescription}
            </p>
            <div className="mt-auto pt-3 flex items-center justify-between border-t border-slate-100">
              <span className="text-slate-900 font-bold text-sm sm:text-base">
                {svc.price || 'Free Diagnosis'}
              </span>
              <span className="text-[var(--brand-primary)] font-semibold text-xs sm:text-sm group-hover:underline">
                View Details
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
