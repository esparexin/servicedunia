import Link from 'next/link';
import { resolveBusinessSettings, type DeviceBrandDto } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { getBrandOfficialSupport } from '@/lib/brandMetadata';

export function BrandRepairGuidanceSection({
  brand,
  settings,
}: {
  brand: DeviceBrandDto;
  settings: SiteSettings;
}) {
  const biz = resolveBusinessSettings(settings);
  const support = getBrandOfficialSupport(brand);

  return (
    <section
      aria-labelledby="independent-vs-authorised-heading"
      className="border-t border-[var(--brand-border)] pt-6 space-y-4"
    >
      <div className="space-y-1.5">
        <h2 id="independent-vs-authorised-heading" className="font-bold text-[var(--brand-text)]">
          Independent Repair vs. Authorised {brand.name} Service
        </h2>
        <p className="text-sm text-[var(--brand-muted)] leading-relaxed max-w-3xl">
          {biz.brandName} is an <strong>independent repair centre</strong> in {biz.address.city}, {biz.address.district} —
          we are not an authorised {brand.name} service centre, partner, or affiliate. Understanding the difference helps you
          choose the right option for your device.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
        <div className="p-4 rounded-xl bg-[var(--brand-bg)] border border-[var(--brand-border)] space-y-1.5">
          <h3 className="font-bold text-[var(--brand-text)]">When to Use Official {brand.name} Support</h3>
          <p className="text-[var(--brand-muted)] leading-relaxed">
            If your {brand.name} product is still within active manufacturer warranty, accidental damage protection, or a brand
            recall program, contact an official {brand.name} service centre first so warranty eligibility stays intact.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[var(--brand-bg)] border border-[var(--brand-border)] space-y-1.5">
          <h3 className="font-bold text-[var(--brand-text)]">When Independent {biz.address.city} Service Helps</h3>
          <p className="text-[var(--brand-muted)] leading-relaxed">
          For out-of-warranty devices, {support.isCctvBrand ? 'camera/recorder faults, or site expansions' : 'physical hinge/screen damage, liquid spills, or when full board replacement is suggested'},{' '}
          {biz.brandName} evaluates {support.isCctvBrand ? 'repair, cabling, and compatible replacement' : 'targeted component-level repair vs. part replacement'} with a written quote and
          stated warranty terms after inspection.
          </p>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-[var(--brand-muted)] leading-relaxed">
        <strong className="text-[var(--brand-text)]">Cost, turnaround &amp; warranty:</strong> Repair pricing and turnaround depend on fault
        scope and model-matched part availability. Written estimates, expected timeline, and applicable repair warranty terms are shared on
        your Job Sheet prior to paid work.
      </p>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm">
        {support.officialSupportUrl && (
          <a
            href={support.officialSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline"
          >
            {support.officialSupportLabel || `Official ${brand.name} Service Locator`} ↗
          </a>
        )}
        <Link
          href="/about#independent-vs-authorised"
          className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline"
        >
          Read full authorised vs. independent comparison →
        </Link>
      </div>
    </section>
  );
}
