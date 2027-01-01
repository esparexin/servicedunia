import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

const COMPARISON_ROWS = [
  {
    topic: 'Warranty Eligibility',
    authorised: 'Covers active manufacturer warranty, AppleCare, and brand recall programs.',
    independent: 'Best suited for out-of-warranty devices, physical/spill damage, or second-opinion diagnostics.',
  },
  {
    topic: 'Repair vs. Replacement',
    authorised: 'Often replaces complete top-cases, logic boards, or sealed drives under OEM policy.',
    independent: 'Evaluates localized component, hinge, port, and power-rail repair alongside full part replacement.',
  },
  {
    topic: 'Diagnostics & Quotes',
    authorised: 'Follows OEM intake rules and brand service centre queue workflows.',
    independent: 'Free initial bench inspection in Macherla with a written Job Sheet estimate before any paid work.',
  },
  {
    topic: 'Parts & Repair Warranty',
    authorised: 'Uses official OEM factory assemblies under manufacturer terms.',
    independent: 'Matches exact model/serial compatible parts with repair-specific warranty terms noted on your Job Sheet.',
  },
  {
    topic: 'Data Recovery & Privacy',
    authorised: 'Warranty drive swaps or board exchanges frequently erase or replace storage.',
    independent: 'Prioritizes read-only file extraction and data backup before storage swaps or OS recovery.',
  },
] as const;

export function IndependentRepairSection({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);

  return (
    <section
      id="independent-vs-authorised"
      aria-labelledby="independent-repair-heading"
      className="border-t border-[var(--brand-border)] pt-6 space-y-4"
    >
      <div className="space-y-1.5 max-w-3xl">
        <h2 id="independent-repair-heading" className="font-bold text-[var(--brand-text)]">
          Authorised vs. Independent Service Centres
        </h2>
        <p className="text-sm text-[var(--brand-muted)] leading-relaxed">
          {biz.brandName} is an <strong>independent computer repair and data recovery centre</strong> in{' '}
          {biz.address.city}, {biz.address.district} — not an authorised service centre for any manufacturer. We encourage
          in-warranty customers to use official brand service centres first, while offering transparent independent repair
          for out-of-warranty{' '}
          <Link href="/services/laptop-repair" className="font-semibold text-[var(--brand-primary)] hover:underline">laptops</Link>,{' '}
          <Link href="/services/macbook-repair" className="font-semibold text-[var(--brand-primary)] hover:underline">MacBooks</Link>,{' '}
          <Link href="/services/desktop-repair" className="font-semibold text-[var(--brand-primary)] hover:underline">desktops</Link>, and{' '}
          <Link href="/services/data-recovery" className="font-semibold text-[var(--brand-primary)] hover:underline">data recovery</Link>.
        </p>
      </div>

      <div className="sd-table-container overflow-x-auto border border-[var(--brand-border)] rounded-xl bg-white">
        <table className="sd-responsive-table w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)] text-[var(--brand-text)]">
              <th scope="col" className="py-3 px-4 font-bold">Factor</th>
              <th scope="col" className="py-3 px-4 font-bold">Manufacturer-Authorised</th>
              <th scope="col" className="py-3 px-4 font-bold">{biz.brandName} (Independent)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--brand-border)]">
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.topic}>
                <td data-label="Factor" className="py-3 px-4 font-semibold text-[var(--brand-text)] align-top">{row.topic}</td>
                <td data-label="Manufacturer-Authorised" className="py-3 px-4 text-[var(--brand-muted)] align-top">{row.authorised}</td>
                <td data-label={`${biz.brandName} (Independent)`} className="py-3 px-4 text-[var(--brand-muted)] align-top">{row.independent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
        Explore detailed guides in our{' '}
        <Link href="/blog" className="font-semibold text-[var(--brand-primary)] hover:underline">Repair &amp; Data Recovery Knowledge Base →</Link>
      </p>
    </section>
  );
}
