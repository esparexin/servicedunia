import Link from 'next/link';
import { resolveBusinessSettings, type ServiceDto } from '@servicedunia/contracts';
import { CardMediaThumb } from '@/components/public/CardMediaThumb';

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
        No services listed yet. Message us on WhatsApp for assistance.
      </p>
    );
  }

  const city = resolveBusinessSettings().address.city;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
      {services.map((svc) => {
        const cat = typeof svc.category === 'object' ? svc.category : null;
        const catSlug = fallbackCategorySlug || cat?.slug || 'services';

        return (
          <Link
            key={svc._id}
            href={`/services/${catSlug}/${svc.slug}`}
            className="card-glow min-w-0 border border-[var(--brand-border)] rounded-xl p-3.5 sm:p-5 flex flex-col gap-2 group"
          >
            <CardMediaThumb
              images={svc.images}
              legacyUrl={svc.image?.secure_url}
              fallbackAlt={`${svc.title} service in ${city}`}
              sizes="(max-width: 1024px) 50vw, 360px"
            />
            <h3 className="text-sm sm:text-lg font-bold text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] transition-colors leading-snug line-clamp-2">
              {svc.title}
            </h3>
            {svc.shortDescription && (
              <p className="text-[var(--brand-muted)] text-xs sm:text-sm leading-relaxed line-clamp-2">
                {svc.shortDescription}
              </p>
            )}
            {svc.price && (
              <p className="mt-auto pt-1.5 text-xs sm:text-sm text-[var(--brand-text)] font-semibold">
                {svc.price}
              </p>
            )}
          </Link>
        );
      })}
    </div>
  );
}
