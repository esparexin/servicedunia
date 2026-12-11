import Link from 'next/link';
import { NAVIGATION_CONFIG, resolveBrandAssets, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';

export default function Footer({ settings }: { settings?: SiteSettings }) {
  const year = new Date().getFullYear();
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const logoSrc = settings?.footerLogo ? resolveAssetUrl(settings.footerLogo) : brand.footerLogo;

  return (
    <footer className="bg-white border-t border-slate-200 mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          <div className="min-w-0">
            <img
              src={logoSrc}
              alt={`${biz.brandName} Logo`}
              width={150}
              height={55}
              className="h-8 sm:h-9 w-auto object-contain mb-2.5"
            />
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-sm">
              Laptop, MacBook, desktop repair, data recovery &amp; IT support in {biz.address.city}, {biz.address.district}.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-6 lg:col-span-3">
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-2 text-xs sm:text-sm">Services</h3>
              <ul className="space-y-1.5 text-[11px] sm:text-xs text-slate-600 leading-snug">
                {NAVIGATION_CONFIG.footerServices.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-2 text-xs sm:text-sm">Company</h3>
              <ul className="space-y-1.5 text-[11px] sm:text-xs text-slate-600 leading-snug">
                {NAVIGATION_CONFIG.footerCompany.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 mb-2 text-xs sm:text-sm">Contact</h3>
              <ul className="space-y-1.5 text-[11px] sm:text-xs text-slate-600 leading-snug break-words">
                <li>{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.stateCode} {biz.address.postalCode}</li>
                <li><a href={biz.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--brand-primary)] font-semibold">{biz.phoneDisplay}</a></li>
                <li><a href={`mailto:${biz.email}`} className="hover:text-[var(--brand-primary)] break-all">{biz.email}</a></li>
                <li>{biz.openingHours.label}</li>
                <li>
                  <a href={biz.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-primary)] hover:underline font-semibold">
                    Google Maps →
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-6 pt-4 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-xs text-slate-600 text-center sm:text-left">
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
