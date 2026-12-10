import Link from 'next/link';

export default function Footer({ settings }: { settings?: any }) {
    const year = new Date().getFullYear();
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const logoUrl = settings?.footerLogo ? (settings.footerLogo.startsWith('http') ? settings.footerLogo : `${API_BASE_URL}${settings.footerLogo}`) : null;

    return (
        <footer className="bg-white border-t border-gray-200 mt-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
                    {/* Brand — spans full width on smallest screens */}
                    <div className="col-span-2 lg:col-span-1">
                        {logoUrl ? (
                            <img src={logoUrl} alt="ServiceDunia Footer" className="h-10 w-auto mb-3 object-contain brightness-0" />
                        ) : (
                            <h2 className="text-lg font-extrabold text-gradient mb-2">ServiceDunia</h2>
                        )}
                        <p className="text-gray-600 text-sm leading-relaxed mb-3">
                            Expert laptop, desktop & CCTV repair in Macherla, Palnadu. Free diagnosis. No hidden charges.
                        </p>
                        <div className="flex gap-2">
                            <a href="https://wa.me/919876543210" target="_blank" rel="noopener" aria-label="WhatsApp" className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center hover:bg-green-500 transition-colors text-sm">💬</a>
                            <a href="tel:+919876543210" aria-label="Call" className="w-8 h-8 rounded-full bg-orange-600 flex items-center justify-center hover:bg-orange-500 transition-colors text-sm">📞</a>
                        </div>
                    </div>

                    {/* Services */}
                    <div>
                        <h3 className="font-semibold text-gray-900 mb-2 text-sm">Services</h3>
                        <ul className="space-y-1.5 text-xs text-gray-600">
                            {[
                                { label: 'Laptop Repair', href: '/services/laptop-repair' },
                                { label: 'CCTV Installation', href: '/services/cctv-services' },
                                { label: 'Software Services', href: '/services/software-services' },
                                { label: 'Data Recovery', href: '/services/data-recovery' },
                                { label: 'Desktop Services', href: '/services/desktop-services' },
                            ].map(l => (
                                <li key={l.href}><Link href={l.href} className="hover:text-orange-500 transition-colors">{l.label}</Link></li>
                            ))}
                        </ul>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="font-semibold text-gray-900 mb-2 text-sm">Quick Links</h3>
                        <ul className="space-y-1.5 text-xs text-gray-600">
                            {[
                                { label: 'Services', href: '/services' },
                                { label: 'Blog', href: '/blog' },
                                { label: 'Contact Us', href: '/contact' },
                                { label: 'Admin Login', href: '/admin/login' },
                            ].map(l => (
                                <li key={l.href}><Link href={l.href} className="hover:text-orange-500 transition-colors">{l.label}</Link></li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="font-semibold text-gray-900 mb-2 text-sm">Contact</h3>
                        <ul className="space-y-1.5 text-xs text-gray-600">
                            <li className="flex gap-1.5"><span>📍</span><span>Macherla, Palnadu, AP</span></li>
                            <li className="flex gap-1.5"><span>📞</span><a href="tel:+919876543210" className="hover:text-orange-500">+91 98765 43210</a></li>
                            <li className="flex gap-1.5"><span>✉️</span><a href="mailto:support@servicedunia.com" className="hover:text-orange-500 break-all">support@servicedunia.com</a></li>
                            <li className="flex gap-1.5"><span>🕐</span>Mon–Sat: 9 AM – 7 PM</li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-gray-200 mt-6 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
                    <p>© {year} ServiceDunia. All rights reserved.</p>
                    <p>Laptop & CCTV Repair in Macherla, Palnadu</p>
                </div>
            </div>
        </footer>
    );
}
