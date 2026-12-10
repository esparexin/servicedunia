import Link from 'next/link';
import { getCategories, getServices } from '@/lib/api';

const whyUs = [
  { icon: '🔬', title: 'Free Diagnosis', desc: 'We check your device at zero cost before any repair begins.' },
  { icon: '✅', title: 'No Hidden Charges', desc: 'Transparent pricing. You pay only what we quote upfront.' },
  { icon: '⚡', title: 'Fast Turnaround', desc: 'Most repairs completed same-day or within 24 hours.' },
  { icon: '🛡️', title: 'Warranty on Work', desc: '30-day service warranty on all repairs done by us.' },
  { icon: '🔒', title: 'Data Privacy', desc: 'Your data stays private. We never access personal files.' },
  { icon: '📍', title: 'Local Experts', desc: 'Born and based in Macherla — we know the local community.' },
];

const serviceAreas = ['Macherla', 'Narasaraopet', 'Sattenapalle', 'Vinukonda', 'Gurazala', 'Palnadu'];

export default async function HomePage() {
  let categories: Awaited<ReturnType<typeof getCategories>>['data'] = [];
  let services: Awaited<ReturnType<typeof getServices>>['data'] = [];

  try {
    const [catRes, svcRes] = await Promise.all([getCategories(), getServices('isPopular=true')]);
    categories = catRes.data;
    services = svcRes.data;
  } catch (_) { }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: 'ServiceDunia',
            description: 'Laptop, Desktop & CCTV Repair Services in Macherla, Palnadu',
            url: 'https://servicedunia.com',
            telephone: '+91-98765-43210',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Macherla',
              addressLocality: 'Macherla',
              addressRegion: 'Andhra Pradesh',
              postalCode: '522426',
              addressCountry: 'IN',
            },
            geo: { '@type': 'GeoCoordinates', latitude: 16.4817, longitude: 79.4394 },
            openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '09:00', closes: '19:00' }],
            priceRange: '₹₹',
          }),
        }}
      />

      {/* ── HERO ── */}
      <section className="relative overflow-hidden section-pad">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-100/60 via-transparent to-orange-50/40 pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative">
          <span className="inline-block px-3 py-1 text-xs font-semibold bg-orange-100 text-orange-700 border border-orange-200 rounded-full mb-3">
            📍 Macherla, Palnadu – Andhra Pradesh
          </span>
          <h1 className="font-extrabold leading-tight mb-3 text-blue-900">
            Laptop &amp; CCTV Repair in<br />
            <span className="text-gradient">Macherla, Palnadu</span>
          </h1>
          <p className="text-gray-600 text-base sm:text-lg max-w-xl mx-auto mb-5">
            Free Diagnosis · No Hidden Charges · Same-Day Service · 30-Day Warranty
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-5">
            <a href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis" target="_blank" rel="noopener noreferrer" className="gradient-accent px-8 py-3.5 rounded-xl font-bold text-base hover:shadow-lg hover:opacity-90 transition-all text-white">
              WhatsApp Free Diagnosis
            </a>
            <a href="tel:+919876543210" className="flex items-center justify-center gap-2 border-2 border-orange-500 text-orange-600 bg-white px-8 py-3.5 rounded-xl font-bold text-base hover:bg-orange-50 transition-colors">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
              </svg>
              Call Us Now
            </a>
          </div>
          {/* Trust stats */}
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs sm:text-sm text-gray-600 font-medium mb-4">
            <span>✓ 500+ Devices Repaired</span>
            <span>✓ 5★ Customer Rating</span>
            <span>✓ 3+ Years Experience</span>
          </div>
          {/* Service areas */}
          <div className="flex flex-wrap justify-center gap-2">
            {serviceAreas.map(area => (
              <span key={area} className="px-3 py-1 border border-blue-200 text-blue-700 rounded-full text-xs font-semibold bg-white/80">
                📍 {area}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── OUR SERVICES ── */}
      <section className="section-pad bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center section-heading">
            <h2 className="font-extrabold mb-2 text-blue-900">Our Services in Macherla</h2>
            <p className="text-gray-600 max-w-xl mx-auto text-sm sm:text-base">
              Professional tech solutions for your home and business across the Palnadu region.
            </p>
          </div>

          {/* 2-col on mobile, 3-col on lg */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {services.map(svc => {
              const cat = typeof svc.category === 'object' ? svc.category : null;
              return (
                <Link
                  key={svc._id}
                  href={`/services/${cat?.slug || 'services'}/${svc.slug}`}
                  className="card-glow border border-blue-50 rounded-2xl p-3.5 sm:p-5 flex flex-col gap-2 sm:gap-3 group hover:border-orange-200"
                >
                  {/* Icon + badge row */}
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-xl sm:text-2xl leading-none">
                      {typeof cat === 'object' && cat?.icon ? cat.icon : '🔧'}
                    </span>
                    <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide rounded-full group-hover:bg-orange-50 group-hover:text-orange-700 transition-colors leading-tight text-right max-w-[90px]">
                      {cat?.name || 'Service'}
                    </span>
                  </div>
                  {/* Title */}
                  <h3 className="text-[13px] sm:text-[18px] font-extrabold text-blue-900 group-hover:text-orange-600 transition-colors leading-tight line-clamp-2">
                    {svc.title}
                  </h3>
                  {/* Description — hidden on mobile 2-col for space */}
                  <p className="hidden sm:block text-gray-600 text-sm leading-relaxed line-clamp-2">
                    {svc.shortDescription}
                  </p>
                  {/* Price + CTA */}
                  <div className="mt-auto pt-2 sm:pt-3 flex items-center justify-between border-t border-gray-100 group-hover:border-orange-100">
                    <span className="text-blue-900 font-black text-[11px] sm:text-base leading-tight">{svc.price}</span>
                    <span className="flex items-center text-orange-600 font-bold text-[10px] sm:text-sm bg-orange-50 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg group-hover:bg-orange-600 group-hover:text-white transition-all">
                      <span className="hidden sm:inline mr-1">Get Service</span>→
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="text-center mt-7">
            <Link href="/services" className="bg-blue-50 text-blue-900 px-7 py-3 rounded-2xl font-bold hover:bg-blue-100 transition-all border border-blue-100 inline-block text-sm sm:text-base">
              View All Repair Services
            </Link>
          </div>
        </div>
      </section>

      {/* ── WHY CHOOSE US ── */}
      <section className="section-pad bg-blue-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center section-heading">
            <h2 className="font-extrabold mb-2 text-blue-900">Why Choose ServiceDunia?</h2>
            <p className="text-gray-600 text-sm sm:text-base">Trusted by hundreds of customers across Palnadu district</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {whyUs.map(w => (
              <div key={w.title} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-3.5 sm:p-5 flex flex-row gap-3 items-start">
                <span className="text-xl sm:text-2xl flex-shrink-0 mt-0.5">{w.icon}</span>
                <div>
                  <h3 className="text-[13px] sm:text-[15px] font-bold text-blue-900 mb-0.5 leading-tight">{w.title}</h3>
                  <p className="text-gray-500 text-[11px] sm:text-[13px] leading-snug hidden sm:block">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOOKING CTA ── */}
      <section className="section-pad gradient-accent">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-extrabold text-white mb-2">Ready to Fix Your Device?</h2>
          <p className="text-white/90 text-sm sm:text-base mb-5 font-medium">Book a service in 60 seconds. Free diagnosis guaranteed.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis" target="_blank" rel="noopener noreferrer" className="bg-white text-orange-600 px-7 py-3.5 rounded-xl font-bold text-base hover:shadow-lg transition-all">
              WhatsApp Free Diagnosis
            </a>
            <a href="tel:+919876543210" className="border-2 border-white text-white px-7 py-3.5 rounded-xl font-bold text-base hover:bg-white/10 transition-colors flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
              </svg>
              Call +91 98765 43210
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
