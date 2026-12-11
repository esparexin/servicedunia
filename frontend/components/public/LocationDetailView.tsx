import Link from 'next/link';
import { resolveBusinessSettings, type ServiceAreaDto } from '@servicedunia/contracts';
import type { Blog, Brand, Category, Service, SiteSettings } from '@/lib/api';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

export function LocationDetailView({
  area,
  categories,
  services,
  brands,
  blogs,
  settings,
  breadcrumbs,
}: {
  area: ServiceAreaDto;
  categories: Category[];
  services: Service[];
  brands: Brand[];
  blogs: Blog[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
}) {
  const biz = resolveBusinessSettings(settings);
  const popularServices = (services.some((s) => s.isPopular) ? services.filter((s) => s.isPopular) : services).slice(0, 6);

  return (
    <div className="section-pad max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
      <BreadcrumbNav items={breadcrumbs} />

      <header className="space-y-3 border-b border-[var(--brand-border)] pb-6">
        <h1 className="font-extrabold text-[var(--brand-text)]">
          Laptop, MacBook, Desktop Repair &amp; Data Recovery in {area.name}
        </h1>
        <p className="text-sm sm:text-base text-[var(--brand-muted)] max-w-3xl">
          {biz.brandName} provides honest bench diagnostics, hardware repairs, SSD/RAM upgrades, and logical data recovery from our {area.name} workshop in {area.district || biz.address.district}, {area.state || biz.address.state}.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs sm:text-sm bg-white border border-[var(--brand-border)] rounded-xl p-4">
          <div>
            <p className="font-semibold text-[var(--brand-text)]">Workshop Address</p>
            <p className="text-[var(--brand-muted)]">
              {biz.address.street}, {area.name}, {biz.address.district}, {biz.address.stateCode} {biz.address.postalCode}
            </p>
          </div>
          <div>
            <p className="font-semibold text-[var(--brand-text)]">Working Hours</p>
            <p className="text-[var(--brand-muted)]">{biz.openingHours.label}</p>
          </div>
          <div>
            <p className="font-semibold text-[var(--brand-text)]">Phone &amp; Directions</p>
            <p className="space-x-3">
              <a href={biz.phoneHref} className="font-semibold text-[var(--brand-primary)] hover:underline">{biz.phoneDisplay}</a>
              <a href={biz.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--brand-primary)] hover:underline">
                Google Maps →
              </a>
            </p>
          </div>
        </div>
      </header>

      {categories.length > 0 && (
        <section aria-labelledby="location-categories-heading" className="space-y-4">
          <h2 id="location-categories-heading" className="font-bold text-[var(--brand-text)]">
            Repair Divisions in {area.name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                href={`/services/${cat.slug}`}
                className="p-4 rounded-xl bg-white border border-[var(--brand-border)] hover:border-[var(--brand-primary)] transition-colors space-y-1.5"
              >
                <h3 className="text-base font-bold text-[var(--brand-text)]">{cat.name}</h3>
                <p className="text-xs sm:text-sm text-[var(--brand-muted)] line-clamp-2">{cat.description}</p>
                <span className="inline-block text-xs font-semibold text-[var(--brand-primary)]">Explore services →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {popularServices.length > 0 && (
        <section aria-labelledby="location-services-heading" className="space-y-4">
          <h2 id="location-services-heading" className="font-bold text-[var(--brand-text)]">
            Popular Services in {area.name}
          </h2>
          <ServiceCardGrid services={popularServices} />
        </section>
      )}

      {brands.length > 0 && (
        <section aria-labelledby="location-brands-heading" className="space-y-3 border-t border-[var(--brand-border)] pt-6">
          <h2 id="location-brands-heading" className="font-bold text-[var(--brand-text)]">
            Brands Supported at Our {area.name} Desk
          </h2>
          <div className="flex flex-wrap gap-2">
            {brands.map((b) => (
              <Link
                key={b._id}
                href={`/brands/${b.slug}`}
                className="min-h-[44px] inline-flex items-center px-3 py-1.5 rounded-lg bg-white border border-[var(--brand-border)] text-xs sm:text-sm font-medium text-[var(--brand-primary)] hover:border-[var(--brand-primary)]"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {blogs.length > 0 && (
        <section aria-labelledby="location-guides-heading" className="space-y-2.5 border-t border-[var(--brand-border)] pt-6">
          <h2 id="location-guides-heading" className="text-lg font-bold text-[var(--brand-text)]">
            Local Troubleshooting &amp; Care Guides
          </h2>
          <ul className="space-y-1.5 text-sm">
            {blogs.slice(0, 4).map((blog) => (
              <li key={blog._id}>
                <Link href={`/blog/${blog.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                  {blog.title} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
