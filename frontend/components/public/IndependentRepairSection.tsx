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
          <Link href="/services/laptop-repair" className="font-semibold text-[var(--brand-primary)] underline underline-offset-2 hover:text-[var(--brand-primary-hover)]">laptops</Link>,{' '}
          <Link href="/services/macbook-repair" className="font-semibold text-[var(--brand-primary)] underline underline-offset-2 hover:text-[var(--brand-primary-hover)]">MacBooks</Link>,{' '}
          <Link href="/services/desktop-repair" className="font-semibold text-[var(--brand-primary)] underline underline-offset-2 hover:text-[var(--brand-primary-hover)]">desktops</Link>, and{' '}
          <Link href="/services/data-recovery" className="font-semibold text-[var(--brand-primary)] underline underline-offset-2 hover:text-[var(--brand-primary-hover)]">data recovery</Link>.
        </p>
      </div>

      <div className="border border-[var(--brand-border)] rounded-xl bg-[var(--brand-surface)] overflow-hidden">
        <table className="w-full text-left border-collapse block md:table text-sm">
          <caption className="visually-hidden">
            Comparison between manufacturer-authorised service centres and {biz.brandName} independent repair centre
          </caption>
          <thead className="hidden md:table-header-group bg-[var(--brand-surface-subtle)] text-[var(--brand-text)]">
            <tr>
              <th scope="col" className="w-[22%] py-3.5 px-4 font-bold border-b border-[var(--brand-border)]">Factor</th>
              <th scope="col" className="w-[39%] py-3.5 px-4 font-bold border-b border-[var(--brand-border)]">Manufacturer-Authorised</th>
              <th scope="col" className="w-[39%] py-3.5 px-4 font-bold text-[var(--brand-primary)] bg-[var(--brand-primary-light)]/50 border-b border-[var(--brand-border)]">
                {biz.brandName} (Independent)
              </th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group divide-y divide-[var(--brand-border)] md:divide-y-0">
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.topic} className="group block md:table-row p-4 space-y-3 md:p-0 md:space-y-0">
                <th
                  scope="row"
                  className="block md:table-cell py-0 md:py-3.5 md:px-4 font-bold text-[var(--brand-text)] align-top text-[15px] md:text-sm leading-snug md:border-b md:border-[var(--brand-border)] md:group-last:border-b-0"
                >
                  {row.topic}
                </th>
                <td className="block md:table-cell py-0 md:py-3.5 md:px-4 align-top border-l-2 border-[var(--brand-border-strong)] pl-3 md:border-l-0 md:pl-4 md:border-b md:border-[var(--brand-border)] md:group-last:border-b-0">
                  <span className="block md:hidden text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)] mb-0.5">
                    Manufacturer-Authorised
                  </span>
                  <span className="block text-sm text-[var(--brand-muted)] leading-relaxed">{row.authorised}</span>
                </td>
                <td className="block md:table-cell py-0 md:py-3.5 md:px-4 align-top border-l-2 border-[var(--brand-primary)] pl-3 md:border-l-0 md:pl-4 md:bg-[var(--brand-primary-light)]/35 md:border-b md:border-[var(--brand-border)] md:group-last:border-b-0">
                  <span className="block md:hidden text-xs font-bold uppercase tracking-wide text-[var(--brand-primary)] mb-0.5">
                    {biz.brandName} (Independent)
                  </span>
                  <span className="block text-sm text-[var(--brand-text)] md:text-[var(--brand-muted)] leading-relaxed">
                    {row.independent}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
        Explore detailed guides in our{' '}
        <Link href="/blog" className="inline-flex items-center min-h-[44px] font-semibold text-[var(--brand-primary)] hover:underline">
          Repair &amp; Data Recovery Knowledge Base →
        </Link>
      </p>
    </section>
  );
}
