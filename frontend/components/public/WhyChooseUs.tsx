import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

export function WhyChooseUs({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const highlights = [
    { title: 'Upfront Inspection', desc: 'Device inspection before any paid work starts.' },
    { title: 'Written Quotes', desc: 'Clear itemized pricing shared prior to repair.' },
    { title: 'Component Care', desc: 'Laptop, MacBook, desktop, and storage servicing.' },
    { title: 'Post-Repair Testing', desc: 'Functional verification before handover.' },
    { title: 'Data Privacy', desc: 'Personal files remain strictly confidential.' },
    { title: `Local in ${biz.address.city}`, desc: `Serving ${biz.address.city} and ${biz.address.district}.` },
  ];

  return (
    <section className="section-pad bg-[var(--brand-bg)] border-t border-[var(--brand-border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <h2 className="font-extrabold text-[var(--brand-text)]">How {biz.brandName} Works</h2>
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
