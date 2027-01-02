import Link from 'next/link';
import type { DeviceBrandDto, ServiceDto } from '@servicedunia/contracts';
import type { DivisionCatalogueConfig } from '@/lib/categoryCatalogue';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { ServiceGroupDirectory } from '@/components/public/ServiceGroupDirectory';

export function DivisionCatalogueView({
  categorySlug,
  config,
  services,
  brands = [],
}: {
  categorySlug: string;
  config: DivisionCatalogueConfig;
  services: ServiceDto[];
  brands?: DeviceBrandDto[];
}) {
  const popularServices = (services.some((s) => s.isPopular) ? services.filter((s) => s.isPopular) : services).slice(0, 6);

  return (
    <div className="space-y-10">
      <section aria-labelledby={`${categorySlug}-common-heading`} className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 id={`${categorySlug}-common-heading`} className="font-bold text-[var(--brand-text)]">{config.heading}</h2>
            <p className="text-sm text-[var(--brand-muted)]">{config.subtitle}</p>
          </div>
          <a href={`#${config.anchorId}`} className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--brand-primary)] hover:underline">
            {config.anchorLabel}
          </a>
        </div>
        <ServiceCardGrid services={popularServices} fallbackCategorySlug={categorySlug} />
      </section>

      {(config.modelSeriesNote || brands.length > 0 || config.quoteCategorySlug) && (
        <section aria-labelledby={`${categorySlug}-brands-heading`} className="bg-white border border-[var(--brand-border)] rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`${categorySlug}-brands-heading`} className="text-base sm:text-lg font-bold text-[var(--brand-text)]">
              Compatible Brands &amp; Systems
            </h2>
            {config.quoteCategorySlug && (
              <Link
                href={`/quote?category=${config.quoteCategorySlug}`}
                className="min-h-[44px] inline-flex items-center text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline"
              >
                Request CCTV Hardware Quote →
              </Link>
            )}
          </div>
          {config.modelSeriesNote && <p className="text-xs sm:text-sm text-[var(--brand-muted)]">{config.modelSeriesNote}</p>}
          {brands.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {brands.map((b) => (
                <Link
                  key={b._id}
                  href={`/brands/${b.slug}`}
                  className="min-h-[44px] inline-flex items-center px-3.5 py-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-bg)] text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:border-[var(--brand-primary)]"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      <ServiceGroupDirectory
        id={config.anchorId}
        title={config.fullTitle}
        subtitle={config.fullSubtitle}
        categorySlug={categorySlug}
        groups={config.groups}
        services={services}
      />
    </div>
  );
}
