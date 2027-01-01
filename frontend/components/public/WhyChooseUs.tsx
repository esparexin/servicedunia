import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

export function WhyChooseUs({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const highlights = [
    { title: 'Independent Service', desc: 'Honest out-of-warranty repair for laptops, MacBooks, and desktops.' },
    { title: 'Upfront Inspection', desc: 'Device inspection before any paid work or part ordering starts.' },
    { title: 'Written Quotes', desc: 'Clear itemized pricing shared via Job Sheet prior to repair.' },
    { title: 'Board & Part Care', desc: 'Component-level repair evaluated alongside part replacement.' },
    { title: 'Data Privacy', desc: 'Personal files remain strictly confidential with read-only recovery.' },
    { title: `Local in ${biz.address.city}`, desc: `Serving ${biz.address.city} and nearby ${biz.address.district} areas.` },
  ];

  return (
    <section className="section-pad bg-[var(--brand-bg)] border-t border-[var(--brand-border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-extrabold text-[var(--brand-text)]">How {biz.brandName} Works</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
            <Link href="/about#independent-vs-authorised" className="text-[var(--brand-primary)] font-semibold hover:underline py-1">
              Authorised vs. independent repair →
            </Link>
            <Link href="/blog" className="text-[var(--brand-primary)] font-semibold hover:underline py-1">
              Repair guides →
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-4 sm:gap-x-8 sm:gap-y-6">
          {highlights.map((item) => (
            <div key={item.title} className="min-w-0 border-t border-[var(--brand-border)] pt-3">
              <h3 className="text-sm sm:text-base font-bold text-[var(--brand-text)] mb-1">{item.title}</h3>
              <p className="text-[var(--brand-muted)] text-xs sm:text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
