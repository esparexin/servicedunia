import Link from 'next/link';
import { ANALYTICS_EVENTS, NAVIGATION_CONFIG, resolveBrandAssets, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export default function Footer({ settings }: { settings?: SiteSettings }) {
  const year = new Date().getFullYear();
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const customLogoSrc = settings?.footerLogo
    ? resolveAssetUrl(settings.footerLogo)
    : settings?.headerLogo
      ? resolveAssetUrl(settings.headerLogo)
      : '';
  const logoSrc = customLogoSrc || brand.fallbackLogo;

  return (
    <footer className="bg-white border-t border-slate-200 mt-6 sm:mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-20 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          <div className="min-w-0">
            <picture>
              {!customLogoSrc && <source type="image/webp" srcSet="/logo.webp" />}
              <img
                src={logoSrc}
                alt={`${biz.brandName} — Computer, Laptop & Data Recovery Center in ${biz.address.city}`}
                width={188}
                height={30}
                loading="lazy"
                decoding="async"
                className="h-6 sm:h-7 w-auto max-w-[168px] sm:max-w-[188px] object-contain mb-0 sm:mb-2.5"
              />
            </picture>
            <p className="hidden sm:block text-slate-600 text-sm leading-relaxed max-w-sm">
              Laptop, MacBook, desktop repair, data recovery &amp; IT support in {biz.address.city}, {biz.address.district}.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-6 lg:col-span-3">
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-1.5 sm:mb-2 text-xs sm:text-sm">Services</h3>
              <ul className="space-y-1 text-[11px] sm:text-xs text-slate-600 leading-snug">
                {NAVIGATION_CONFIG.footerServices.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex items-center min-h-[24px] py-0.5 hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-1.5 sm:mb-2 text-xs sm:text-sm">Company</h3>
              <ul className="space-y-1 text-[11px] sm:text-xs text-slate-600 leading-snug">
                {NAVIGATION_CONFIG.footerCompany.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex items-center min-h-[24px] py-0.5 hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-1.5 sm:mb-2 text-xs sm:text-sm">Contact</h3>
              <ul className="space-y-1 text-[11px] sm:text-xs text-slate-600 leading-snug break-words">
                <li className="hidden sm:list-item">{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.stateCode} {biz.address.postalCode}</li>
                <li>
                  <TrackedActionLink
                    eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
                    placement="footer"
                    targetType="whatsapp"
                    href={biz.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[24px] py-0.5 hover:text-[var(--brand-primary)] font-semibold"
                  >
                    {biz.whatsappDisplay}
                  </TrackedActionLink>
                </li>
                <li>
                  <a href={`mailto:${biz.email}`} className="inline-flex items-center min-h-[24px] py-0.5 hover:text-[var(--brand-primary)] sm:break-all">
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
                    className="inline-flex items-center min-h-[24px] py-0.5 text-[var(--brand-primary)] hover:underline font-semibold"
                  >
                    Google Maps →
                  </TrackedActionLink>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-4 sm:mt-6 pt-3 sm:pt-4 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-600 text-center sm:text-left">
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
