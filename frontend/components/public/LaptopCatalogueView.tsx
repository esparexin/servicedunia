import Link from 'next/link';
import type { DeviceBrandDto, ServiceDto } from '@servicedunia/contracts';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { ServiceGroupDirectory } from '@/components/public/ServiceGroupDirectory';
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
            <p className="text-sm text-[var(--brand-muted)]">
              Select a laptop brand to view supported model families and applicable repairs. Apple laptops are covered under{' '}
              <Link href="/services/macbook-repair" className="font-semibold text-[var(--brand-primary)] hover:underline">MacBook Repair</Link>.
            </p>
          </div>
          <nav aria-label="Laptop brand filter" className="flex flex-wrap gap-2">
            <Link href="/services/laptop-repair" scroll={false} className={brandTabClass(!selectedBrand)}>All Brands</Link>
            {brands.map((brand) => (
              <Link
                key={brand._id}
                href={`/services/laptop-repair?brand=${brand.slug}`}
                scroll={false}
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

      <ServiceGroupDirectory
        id="full-laptop-catalogue"
        title="Full Laptop Repair Catalogue"
        subtitle="Complete repair groups available at ServiceDunia Macherla. Standard diagnosis carries no repair charge."
        categorySlug="laptop-repair"
        groups={LAPTOP_REPAIR_GROUPS}
        services={services}
      />
    </div>
  );
}
