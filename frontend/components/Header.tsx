'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: 'Blog', href: '/blog' },
    { label: 'Contact', href: '/contact' },
];

export default function Header({ settings }: { settings?: any }) {
    const [isOpen, setIsOpen] = useState(false);
    const pathname = usePathname();

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const logoUrl = settings?.headerLogo
        ? (settings.headerLogo.startsWith('http') ? settings.headerLogo : `${API_BASE_URL}${settings.headerLogo}`)
        : "/logo.png";

    const isActive = (href: string) =>
        href === '/' ? pathname === '/' : pathname.startsWith(href);

    return (
        <header className="sticky top-0 z-40 bg-white/98 backdrop-blur-md border-b border-gray-100 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16 sm:h-18">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-2 flex-shrink-0">
                    {logoUrl === '/logo.png' ? (
                        <Image src="/logo.png" alt="ServiceDunia Logo" width={200} height={56} className="h-10 sm:h-12 w-auto" priority />
                    ) : (
                        <img src={logoUrl} alt="ServiceDunia Logo" className="h-10 sm:h-12 w-auto" />
                    )}
                </Link>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center gap-1 lg:gap-2">
                    {navLinks.map(l => (
                        <Link
                            key={l.href}
                            href={l.href}
                            className={`px-3.5 py-2 rounded-lg text-[15px] font-medium transition-all ${
                                isActive(l.href)
                                    ? 'bg-blue-50 text-blue-900 font-semibold'
                                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                            }`}
                        >
                            {l.label}
                        </Link>
                    ))}
                </nav>

                {/* Desktop CTA */}
                <div className="hidden md:flex items-center gap-3">
                    <a
                        href="tel:+919876543210"
                        className="flex items-center gap-2 text-[15px] font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 border border-orange-200 px-4 py-2 rounded-lg hover:bg-orange-100 transition-all"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                        </svg>
                        +91 98765 43210
                    </a>
                    <a
                        href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gradient-brand px-5 py-2.5 rounded-lg text-[15px] font-bold hover:opacity-90 transition-opacity"
                    >
                        Free Diagnosis
                    </a>
                </div>

                {/* Mobile: Call + Hamburger */}
                <div className="md:hidden flex items-center gap-2">
                    <a
                        href="tel:+919876543210"
                        className="flex items-center gap-1.5 text-orange-600 font-bold text-sm px-3 py-2 rounded-lg bg-orange-50 border border-orange-200"
                        aria-label="Call Us"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                        </svg>
                        Call
                    </a>
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        aria-label="Toggle menu"
                        className="p-2 text-gray-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors border border-gray-200"
                    >
                        {isOpen ? (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {isOpen && (
                <div className="md:hidden mobile-menu-enter bg-white border-t border-gray-100 px-4 py-4 shadow-lg">
                    <div className="grid grid-cols-2 gap-2 mb-3">
                        {navLinks.map(l => (
                            <Link
                                key={l.href}
                                href={l.href}
                                onClick={() => setIsOpen(false)}
                                className={`py-3 px-4 rounded-xl text-[15px] font-semibold transition-all text-center ${
                                    isActive(l.href)
                                        ? 'bg-blue-900 text-white shadow-sm'
                                        : 'bg-gray-50 text-gray-700 hover:bg-blue-50 hover:text-blue-900 border border-gray-100'
                                }`}
                            >
                                {l.label}
                            </Link>
                        ))}
                    </div>
                    <a
                        href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsOpen(false)}
                        className="block gradient-accent text-white text-center py-3.5 rounded-xl font-bold text-base"
                    >
                        WhatsApp Free Diagnosis
                    </a>
                </div>
            )}
        </header>
    );
}
