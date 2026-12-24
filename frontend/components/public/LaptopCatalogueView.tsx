import Link from 'next/link';
import type { DeviceBrandDto, ServiceDto } from '@servicedunia/contracts';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import {
  LAPTOP_REPAIR_GROUPS,
  filterServicesByBrand,
  getBrandLaptopFamilies,
} from '@/lib/laptopCatalogue';

const BRAND_TAB_BASE = 'min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors';
const brandTabClass = (active: boolean) =>
  `${BRAND_TAB_BASE} ${
    active
      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-semibold'
      : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)]'
  }`;

export function LaptopCatalogueView({
  services,
  brands,
  selectedBrandSlug,
}: {
  services: ServiceDto[];
  brands: DeviceBrandDto[];
  selectedBrandSlug?: string;
}) {
  const popularServices = (services.some((s) => s.isPopular) ? services.filter((s) => s.isPopular) : services).slice(0, 6);
  const selectedBrand = selectedBrandSlug ? brands.find((b) => b.slug === selectedBrandSlug) : undefined;
  const brandServices = selectedBrand ? filterServicesByBrand(services, selectedBrand.slug) : [];
  const brandFamilies = selectedBrand ? getBrandLaptopFamilies(selectedBrand) : [];
  const serviceBySlug = new Map(services.map((s) => [s.slug, s]));
  const groupedSlugs = new Set(LAPTOP_REPAIR_GROUPS.flatMap((g) => g.slugs));
  const extraServices = services.filter((s) => !groupedSlugs.has(s.slug));

  return (
    <div className="space-y-10">
      <section aria-labelledby="common-repairs-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 id="common-repairs-heading" className="font-bold text-[var(--brand-text)]">Common Laptop Repairs</h2>
            <p className="text-sm text-[var(--brand-muted)]">Most requested repairs across Macherla and Palnadu with free inspection first.</p>
          </div>
          <a href="#full-laptop-catalogue" className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--brand-primary)] hover:underline">
            View all laptop repairs →
          </a>
        </div>
        <ServiceCardGrid services={popularServices} fallbackCategorySlug="laptop-repair" />
      </section>

      {brands.length > 0 && (
        <section aria-labelledby="browse-by-brand-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-4">
          <div className="space-y-1">
            <h2 id="browse-by-brand-heading" className="font-bold text-[var(--brand-text)]">Browse by Brand</h2>
            <p className="text-sm text-[var(--brand-muted)]">Select a laptop brand to view supported model families and applicable repairs. Apple laptops are covered under{' '}
              <Link href="/services/macbook-repair" className="font-semibold text-[var(--brand-primary)] hover:underline">MacBook Repair</Link>.
            </p>
          </div>
          <nav aria-label="Laptop brand filter" className="flex flex-wrap gap-2">
            <Link href="/services/laptop-repair" className={brandTabClass(!selectedBrand)}>
              All Brands
            </Link>
            {brands.map((brand) => (
              <Link
                key={brand._id}
                href={`/services/laptop-repair?brand=${brand.slug}`}
                className={brandTabClass(selectedBrand?.slug === brand.slug)}
              >
                {brand.name}
              </Link>
            ))}
          </nav>

          {selectedBrand && (
            <div className="p-4 sm:p-5 rounded-xl bg-white border border-[var(--brand-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-[var(--brand-text)]">{selectedBrand.name} Laptop Repairs in Macherla</h3>
                <Link href={`/brands/${selectedBrand.slug}`} className="text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline">
                  View all {selectedBrand.name} services →
                </Link>
              </div>
              {brandFamilies.length > 0 && (
                <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
                  Supported families: {brandFamilies.join(', ')} (other {selectedBrand.name} models are inspected by serial number at intake).
                </p>
              )}
              {brandServices.length === 0 ? (
                <p className="text-sm text-[var(--brand-muted)]">No published services are mapped to {selectedBrand.name} yet.</p>
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {brandServices.map((svc) => (
                    <li key={svc._id}>
                      <Link
                        href={`/services/laptop-repair/${svc.slug}`}
                        className="min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--brand-border)] hover:border-[var(--brand-primary)] text-sm font-semibold text-[var(--brand-primary)]"
                      >
                        <span>{svc.title}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      <section id="full-laptop-catalogue" aria-labelledby="full-catalogue-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-5">
        <div className="space-y-1">
          <h2 id="full-catalogue-heading" className="font-bold text-[var(--brand-text)]">Full Laptop Repair Catalogue</h2>
          <p className="text-sm text-[var(--brand-muted)]">Complete repair groups available at ServiceDunia Macherla. Standard diagnosis carries no repair charge.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LAPTOP_REPAIR_GROUPS.map((group) => {
            const matched = group.slugs.map((slug) => serviceBySlug.get(slug)).filter((s): s is ServiceDto => Boolean(s));
            if (matched.length === 0) return null;
            return (
              <div key={group.id} className="p-4 rounded-xl bg-white border border-[var(--brand-border)] space-y-2.5">
                <h3 className="font-bold text-base text-[var(--brand-text)]">{group.title}</h3>
                {group.note && <p className="text-xs text-[var(--brand-muted)] leading-relaxed">{group.note}</p>}
                <ul className="space-y-1.5">
                  {matched.map((svc) => (
                    <li key={`${group.id}-${svc._id}`}>
                      <Link href={`/services/laptop-repair/${svc.slug}`} className="min-h-[44px] flex items-start justify-between gap-2 py-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline">
                        <span>{svc.title}</span>
                        <span aria-hidden="true" className="shrink-0">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {group.id === 'data' && (
                  <Link href="/services/data-recovery" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[var(--brand-green)] hover:underline">
                    Explore Dedicated Data Recovery Services →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
        {extraServices.length > 0 && <ServiceCardGrid services={extraServices} fallbackCategorySlug="laptop-repair" />}
      </section>
    </div>
  );
}
