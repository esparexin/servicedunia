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
            className="card-glow border border-blue-100 rounded-2xl p-4 sm:p-5 flex flex-col gap-2.5 group hover:border-orange-300"
          >
            <div className="flex items-start justify-between gap-2">
              <span aria-hidden="true" className="text-2xl leading-none">
                {cat?.icon || '🔧'}
              </span>
              <span className="px-2 py-0.5 bg-blue-50 text-blue-800 text-[11px] font-bold uppercase tracking-wide rounded-full group-hover:bg-orange-50 group-hover:text-orange-800 transition-colors">
                {cat?.name || 'Service'}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-blue-900 group-hover:text-orange-600 transition-colors leading-snug line-clamp-2">
              {svc.title}
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed line-clamp-2">
              {svc.shortDescription}
            </p>
            <div className="mt-auto pt-3 flex items-center justify-between border-t border-slate-100">
              <span className="text-blue-900 font-extrabold text-sm sm:text-base">
                {svc.price || 'Free Diagnosis'}
              </span>
              <span className="text-orange-700 font-bold text-xs sm:text-sm bg-orange-50 px-3 py-1 rounded-lg group-hover:bg-orange-600 group-hover:text-white transition-colors">
                View →
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
