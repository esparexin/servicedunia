import Link from 'next/link';
import { NAVIGATION_CONFIG, resolveBrandAssets, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';

export default function Footer({ settings }: { settings?: SiteSettings }) {
  const year = new Date().getFullYear();
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const logoSrc = settings?.footerLogo ? resolveAssetUrl(settings.footerLogo) : brand.footerLogo;

  return (
    <footer className="bg-white border-t border-slate-200 mt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <img
              src={logoSrc}
              alt={`${biz.brandName} Logo`}
              width={150}
              height={55}
              className="h-9 w-auto object-contain mb-3"
            />
            <p className="text-slate-600 text-sm leading-relaxed">
              Laptop, MacBook, desktop, printer, networking, CCTV, mobile repair &amp; IT support in {biz.address.city}, {biz.address.district}.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">Services</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {NAVIGATION_CONFIG.footerServices.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">Company</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {NAVIGATION_CONFIG.footerCompany.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-[var(--brand-primary)] transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">Contact</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              <li>{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.stateCode} {biz.address.postalCode}</li>
              <li><a href={biz.phoneHref} className="hover:text-[var(--brand-primary)] font-semibold">{biz.phoneDisplay}</a></li>
              <li><a href={`mailto:${biz.email}`} className="hover:text-[var(--brand-primary)] break-all">{biz.email}</a></li>
              <li>{biz.openingHours.label}</li>
              <li>
                <a href={biz.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-primary)] hover:underline font-semibold">
                  View on Google Maps →
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-6 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <p>© {year} {biz.brandName}. All rights reserved.</p>
          <p>{biz.address.city}, {biz.address.district}, {biz.address.state}</p>
        </div>
      </div>
    </footer>
  );
}
