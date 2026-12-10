import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

export function WhyChooseUs({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const highlights = [
    { title: 'Free Diagnosis', desc: 'Device inspection before any repair approval.' },
    { title: 'Transparent Quotes', desc: 'Clear upfront communication with no hidden fees.' },
    { title: 'Chip-Level Expertise', desc: 'Laptop, desktop motherboard, data recovery & IT support.' },
    { title: 'Quality-Tested Parts', desc: 'Reliable components and thorough post-repair checks.' },
    { title: 'Data Privacy', desc: 'Your files and personal data remain strictly respected.' },
    { title: `Local in ${biz.address.city}`, desc: `Serving ${biz.address.city} and ${biz.address.district} district.` },
  ];

  return (
    <section className="section-pad bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center section-heading">
          <h2 className="font-extrabold mb-2 text-slate-900">Why Choose {biz.brandName}?</h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Trusted technical support across {biz.address.district} district
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {highlights.map((item, idx) => (
            <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-5 flex gap-3.5 items-start">
              <span aria-hidden="true" className="text-xs font-bold text-[var(--brand-primary)] bg-[#EFF6FF] rounded-md px-2 py-1 mt-0.5">
                0{idx + 1}
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">{item.title}</h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-snug">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
