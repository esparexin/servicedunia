import { BUSINESS_SETTINGS } from '@servicedunia/contracts';

const HIGHLIGHTS = [
  { icon: '🔬', title: 'Free Diagnosis', desc: 'Device inspection at zero cost before any repair begins.' },
  { icon: '✅', title: 'Transparent Quotes', desc: 'Clear upfront communication with no hidden fees.' },
  { icon: '⚡', title: 'Chip-Level Expertise', desc: 'Motherboard, laptop, desktop, data recovery & IT support.' },
  { icon: '🛡️', title: 'Quality-Tested Parts', desc: 'Reliable components and thorough post-repair verification.' },
  { icon: '🔒', title: 'Data Privacy', desc: 'Your files and personal data remain strictly respected.' },
  { icon: '📍', title: `Local in ${BUSINESS_SETTINGS.address.city}`, desc: `Serving ${BUSINESS_SETTINGS.address.city} and ${BUSINESS_SETTINGS.address.district} district.` },
];

export function WhyChooseUs() {
  return (
    <section className="section-pad bg-blue-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center section-heading">
          <h2 className="font-extrabold mb-2 text-blue-900">Why Choose {BUSINESS_SETTINGS.brandName}?</h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Trusted technical support across {BUSINESS_SETTINGS.address.district} district
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-blue-100 shadow-sm rounded-2xl p-4 sm:p-5 flex gap-3 items-start"
            >
              <span aria-hidden="true" className="text-2xl flex-shrink-0">
                {item.icon}
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-blue-900 mb-0.5">{item.title}</h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-snug">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
