import Link from 'next/link';
import { ANALYTICS_EVENTS, NAVIGATION_CONFIG, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export default function Footer({ settings }: { settings?: SiteSettings }) {
  const year = new Date().getFullYear();
  const biz = resolveBusinessSettings(settings);

  return (
    <footer className="bg-white border-t border-slate-200 mt-4 sm:mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3.5 sm:pt-10 sd-floating-clearance">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-2.5 sm:gap-6 lg:gap-8">
          <div className="min-w-0">
            <BrandLogo
              settings={settings}
              variant="footer"
              size="sm"
              lazy
              alt={`${biz.brandName} — Computer, Laptop & Data Recovery Center in ${biz.address.city}`}
              className="mb-0 sm:mb-2.5"
            />
            <p className="hidden sm:block text-slate-600 text-sm leading-relaxed max-w-sm">
              Laptop, MacBook, desktop repair, data recovery &amp; IT support in {biz.address.city}, {biz.address.district}.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-6 lg:col-span-3">
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-1 sm:mb-2 text-xs sm:text-sm">Services</h3>
              <ul className="space-y-0.5 sm:space-y-1 text-[11px] sm:text-xs text-slate-600 leading-snug">
                {NAVIGATION_CONFIG.footerServices.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex items-center min-h-[24px] sm:py-0.5 hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-1 sm:mb-2 text-xs sm:text-sm">Company</h3>
              <ul className="space-y-0.5 sm:space-y-1 text-[11px] sm:text-xs text-slate-600 leading-snug">
                {NAVIGATION_CONFIG.footerCompany.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex items-center min-h-[24px] sm:py-0.5 hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-1 sm:mb-2 text-xs sm:text-sm">Contact</h3>
              <ul className="space-y-0.5 sm:space-y-1 text-[11px] sm:text-xs text-slate-600 leading-snug break-words">
                <li className="hidden sm:list-item">{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.stateCode} {biz.address.postalCode}</li>
                <li>
                  <TrackedActionLink
                    eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
                    placement="footer"
                    targetType="whatsapp"
                    href={biz.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[24px] sm:py-0.5 hover:text-[var(--brand-primary)] font-semibold"
                  >
                    {biz.whatsappDisplay}
                  </TrackedActionLink>
                </li>
                <li>
                  <a href={`mailto:${biz.email}`} className="inline-flex items-center min-h-[24px] sm:py-0.5 hover:text-[var(--brand-primary)] sm:break-all">
                    <span className="sm:hidden">Email Us</span>
                    <span className="hidden sm:inline">{biz.email}</span>
                  </a>
                </li>
                <li className="hidden sm:list-item">{biz.openingHours.label}</li>
                <li>
                  <TrackedActionLink
                    eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK}
                    placement="footer"
                    targetType="google_maps"
                    href={biz.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[24px] sm:py-0.5 text-[var(--brand-primary)] hover:underline font-semibold"
                  >
                    Google Maps →
                  </TrackedActionLink>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-2.5 sm:mt-6 pt-2 sm:pt-4 flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-1 text-[11px] sm:text-xs text-slate-600 text-center sm:text-left">
          <p>© {year} {biz.brandName}. All rights reserved.</p>
          <p>
            <Link href="/locations/macherla" className="hover:text-[var(--brand-primary)] hover:underline font-medium">
              {biz.address.city}
            </Link>
            , {biz.address.district}, {biz.address.state}
          </p>
        </div>
      </div>
    </footer>
  );
}
