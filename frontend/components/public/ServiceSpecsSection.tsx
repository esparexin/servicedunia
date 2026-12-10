import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';
import {
  DEFAULT_TECHNICIAN_CHECKS,
  formatSymptomLabel,
  getPublishedServiceBrands,
  getServiceLimitations,
} from '@/lib/laptopCatalogue';

export function ServiceSpecsSection({
  service,
  categorySlug,
}: {
  service: ServiceDto;
  categorySlug: string;
}) {
  const symptoms = service.symptomKeys || [];
  const brands = getPublishedServiceBrands(service);
  const families = service.supportedModelFamilies || [];
  const limitations = getServiceLimitations(service);
  const showDataRecoveryLink =
    categorySlug === 'laptop-repair' &&
    (service.slug.includes('data-transfer') || service.slug.includes('ram-ssd') || service.slug.includes('liquid'));

  return (
    <div className="space-y-6 border-t border-[var(--brand-border)] pt-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {symptoms.length > 0 && (
          <section aria-labelledby="symptoms-heading" className="space-y-2">
            <h2 id="symptoms-heading" className="text-lg font-bold text-[var(--brand-text)]">Common Symptoms Covered</h2>
            <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--brand-muted)]">
              {symptoms.map((key) => (
                <li key={key}>{formatSymptomLabel(key)}</li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="technician-checks-heading" className="space-y-2">
          <h2 id="technician-checks-heading" className="text-lg font-bold text-[var(--brand-text)]">What Our Technician Checks</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--brand-muted)]">
            {DEFAULT_TECHNICIAN_CHECKS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      {(brands.length > 0 || families.length > 0 || limitations.length > 0) && (
        <section aria-labelledby="compatibility-heading" className="space-y-3 border-t border-[var(--brand-border)] pt-6">
          <h2 id="compatibility-heading" className="text-lg font-bold text-[var(--brand-text)]">Supported Brands, Models &amp; Parts Limits</h2>

          {brands.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--brand-text)]">Supported Brands</p>
              <div className="flex flex-wrap gap-2">
                {brands.map((b) => (
                  <Link
                    key={b._id}
                    href={`/services/${categorySlug}?brand=${b.slug}`}
                    className="min-h-[44px] inline-flex items-center px-3 py-1.5 rounded-lg border border-[var(--brand-border)] bg-white text-xs sm:text-sm font-medium text-[var(--brand-primary)] hover:border-[var(--brand-primary)]"
                  >
                    {b.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {families.length > 0 && (
            <p className="text-sm text-[var(--brand-muted)]">
              <span className="font-semibold text-[var(--brand-text)]">Common model families:</span> {families.join(', ')} (other series confirmed at intake).
            </p>
          )}

          <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[var(--brand-muted)]">
            {limitations.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>

          {showDataRecoveryLink && (
            <p className="text-sm">
              Need help rescuing deleted files or unreadable drives?{' '}
              <Link href="/services/data-recovery" className="font-semibold text-[var(--brand-green)] hover:underline">
                Visit Data Recovery in Macherla →
              </Link>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
