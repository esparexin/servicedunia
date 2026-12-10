import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';

export default function Footer({ settings }: { settings?: SiteSettings }) {
  const year = new Date().getFullYear();
  const biz = resolveBusinessSettings(settings);
  const logoUrl = settings?.footerLogo ? resolveAssetUrl(settings.footerLogo) : null;

  return (
    <footer className="bg-white border-t border-slate-200 mt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div className="col-span-2 lg:col-span-1">
            {logoUrl ? (
              <img src={logoUrl} alt={`${biz.brandName} Logo`} className="h-10 w-auto mb-3 object-contain" />
            ) : (
              <h2 className="text-lg font-extrabold text-gradient mb-2">{biz.brandName}</h2>
            )}
            <p className="text-slate-600 text-sm leading-relaxed mb-3">
              Laptop, desktop, chip-level repair, data recovery &amp; IT support in {biz.address.city}, {biz.address.district}.
            </p>
            <div className="flex gap-2">
              <a
                href={biz.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-lg bg-[#128C7E] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors"
              >
                WhatsApp Diagnosis
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">Services</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {[
                { label: 'Laptop Repair', href: '/services/laptop-repair' },
                { label: 'Desktop Services', href: '/services/desktop-services' },
                { label: 'Data Recovery', href: '/services/data-recovery' },
                { label: 'Software Services', href: '/services/software-services' },
                { label: 'All Services', href: '/services' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-orange-600 transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">Company</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {[
                { label: 'Home', href: '/' },
                { label: 'About Us', href: '/about' },
                { label: 'Contact Us', href: '/contact' },
                { label: 'Knowledge Base & Blog', href: '/blog' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-orange-600 transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">Contact</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              <li>{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.stateCode} {biz.address.postalCode}</li>
              <li><a href={biz.phoneHref} className="hover:text-orange-600 font-semibold">{biz.phoneDisplay}</a></li>
              <li><a href={`mailto:${biz.email}`} className="hover:text-orange-600 break-all">{biz.email}</a></li>
              <li>{biz.openingHours.label}</li>
              <li>
                <a href={biz.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline font-semibold">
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
