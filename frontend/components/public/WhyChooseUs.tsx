import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

export function WhyChooseUs({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const highlights = [
    { title: 'Free Diagnosis', desc: 'Complete device inspection before any repair approval.' },
    { title: 'Transparent Quotes', desc: 'Clear upfront pricing with zero hidden charges.' },
    { title: 'Component-Level Care', desc: 'Laptop, MacBook, desktop repair, data recovery & IT support.' },
    { title: 'Quality-Tested Parts', desc: 'Reliable components with thorough post-repair checks.' },
    { title: 'Data Privacy', desc: 'Your files and personal data stay strictly private.' },
    { title: `Local in ${biz.address.city}`, desc: `Serving ${biz.address.city} and ${biz.address.district} district.` },
  ];

  return (
    <section className="section-pad bg-[var(--brand-bg)] border-t border-[var(--brand-border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center section-heading">
          <h2 className="font-extrabold mb-2 text-[var(--brand-text)]">Why Choose {biz.brandName}?</h2>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base">
            Trusted technical support across {biz.address.district} district
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5 sm:gap-x-8 sm:gap-y-6">
          {highlights.map((item) => (
            <div key={item.title} className="min-w-0 border-t border-[var(--brand-border)] pt-3 sm:pt-4">
              <h3 className="text-sm sm:text-base font-bold text-[var(--brand-text)] mb-1">{item.title}</h3>
              <p className="text-[var(--brand-muted)] text-xs sm:text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
