import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';
import { formatSymptomLabel, getPublishedServiceBrands } from '@/lib/laptopCatalogue';
import { getServiceTechnicalGuide } from '@/lib/serviceKnowledge';

export function ServiceSpecsSection({ service, categorySlug }: { service: ServiceDto; categorySlug: string }) {
  const symptoms = service.symptomKeys || [];
  const brands = getPublishedServiceBrands(service);
  const families = service.supportedModelFamilies || [];
  const guide = getServiceTechnicalGuide(service, categorySlug);
  const showDataRecoveryLink =
    (categorySlug === 'laptop-repair' || categorySlug === 'macbook-repair' || categorySlug === 'desktop-repair') &&
    ['data-transfer', 'ram-ssd', 'liquid', 'macos-recovery', 'windows-os'].some((token) => service.slug.includes(token));
  const showHingeLink = service.slug === 'laptop-screen-display-replacement-macherla';
  const showAuthorisedLink =
    service.slug.includes('motherboard') || service.slug.includes('macbook-air-pro') || categorySlug === 'data-recovery';
  const isCctvService = categorySlug === 'cctv-service' || Boolean(service.deviceTypes?.includes('CCTV'));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {symptoms.length > 0 && (
          <section aria-labelledby="symptoms-heading" className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
            <h2 id="symptoms-heading" className="text-base sm:text-lg font-bold text-[var(--brand-text)]">Common Symptoms Covered</h2>
            <ul className="space-y-2 text-sm text-[var(--brand-muted)]">
              {symptoms.map((key) => (
                <li key={key} className="flex items-start gap-2.5">
                  <span className="font-bold text-[var(--brand-primary)] shrink-0" aria-hidden="true">•</span>
                  <span>{formatSymptomLabel(key)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="causes-heading" className={`bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3 ${symptoms.length === 0 ? 'md:col-span-2' : ''}`}>
          <h2 id="causes-heading" className="text-base sm:text-lg font-bold text-[var(--brand-text)]">Possible Causes</h2>
          <ul className="space-y-2 text-sm text-[var(--brand-muted)]">
            {guide.possibleCauses.map((cause) => (
              <li key={cause} className="flex items-start gap-2.5">
                <span className="font-bold text-[var(--brand-primary)] shrink-0" aria-hidden="true">•</span>
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="technician-checks-heading" className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
        <h2 id="technician-checks-heading" className="text-base sm:text-lg font-bold text-[var(--brand-text)]">Technician Diagnosis &amp; Repair Options</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm text-[var(--brand-muted)]">
          {guide.diagnosisOptions.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span className="font-bold text-[var(--brand-green)] shrink-0" aria-hidden="true">✓</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs sm:text-sm text-[var(--brand-muted)] border-t border-[var(--brand-border)] pt-3">
          <span className="font-semibold text-[var(--brand-text)]">Repair vs. replacement:</span> {guide.repairVsReplace}
        </p>
        <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
          <span className="font-semibold text-[var(--brand-text)]">Cost, turnaround &amp; warranty:</span> {guide.costAndWarranty}
        </p>
      </section>

      <section aria-labelledby="compatibility-heading" className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 id="compatibility-heading" className="text-base sm:text-lg font-bold text-[var(--brand-text)]">Supported Brands, Models &amp; Parts Limits</h2>
        {brands.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-muted)]">Supported Brands</p>
            <div className="flex flex-wrap gap-2">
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
          </div>
        )}
        {families.length > 0 && (
          <p className="text-sm text-[var(--brand-muted)]">
            <span className="font-semibold text-[var(--brand-text)]">Common model families:</span> {families.join(', ')} (other series confirmed at intake).
          </p>
        )}
        <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--brand-muted)] border-t border-[var(--brand-border)] pt-3">
          {guide.limitations.map((limit) => (
            <li key={limit} className="flex items-start gap-2"><span aria-hidden="true">–</span><span>{limit}</span></li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm pt-1">
          <Link href="/locations/macherla" className="font-semibold text-[var(--brand-primary)] hover:underline">Macherla Repair Centre Coverage →</Link>
          {showHingeLink && (
            <Link href="/services/laptop-repair/laptop-hinge-body-casing-repair-macherla" className="font-semibold text-[var(--brand-primary)] hover:underline">
              Laptop Hinge &amp; Bezel Repair →
            </Link>
          )}
          {showAuthorisedLink && (
            <Link href="/about#independent-vs-authorised" className="font-semibold text-[var(--brand-primary)] hover:underline">
              Authorised vs. Independent Service →
            </Link>
          )}
          {showDataRecoveryLink && (
            <Link href="/services/data-recovery" className="font-semibold text-[var(--brand-green)] hover:underline">Dedicated Data Recovery in Macherla →</Link>
          )}
          {isCctvService && (
            <>
              <Link href="/quote?category=cctv-cameras" className="font-semibold text-[var(--brand-primary)] hover:underline">Browse CCTV Cameras &amp; DVR/NVR in Smart Quote →</Link>
              <Link href="/quote?category=cctv-accessories-power-connectors" className="font-semibold text-[var(--brand-primary)] hover:underline">Cables, SMPS &amp; Accessories →</Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
