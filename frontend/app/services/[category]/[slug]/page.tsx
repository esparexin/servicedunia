import type { Metadata } from 'next';
import Link from 'next/link';
import { getServiceBySlug, getServices } from '@/lib/api';

type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    try {
        const res = await getServiceBySlug(slug);
        const svc = res.data;
        return {
            title: svc.seoTitle || svc.title,
            description: svc.seoDescription || svc.shortDescription,
        };
    } catch {
        return { title: 'Service' };
    }
}

export async function generateStaticParams() {
    try {
        const res = await getServices();
        return res.data.map(s => {
            const cat = typeof s.category === 'object' ? s.category : { slug: 'services' };
            return { category: cat.slug, slug: s.slug };
        });
    } catch {
        return [];
    }
}

const steps = [
    { label: 'Diagnosis', icon: '🔍' },
    { label: 'Quote & Approval', icon: '📋' },
    { label: 'Repair', icon: '🔧' },
    { label: 'Testing', icon: '✅' },
    { label: 'Delivery', icon: '📦' },
];

const benefits = [
    'Free diagnosis before any repair',
    'Genuine & quality-tested parts used',
    '30-day warranty on all repairs',
    'Experienced & certified technicians',
    'Transparent pricing – no hidden costs',
];

export default async function ServiceDetailPage({ params }: Props) {
    const { category, slug } = await params;
    let service: Awaited<ReturnType<typeof getServiceBySlug>>['data'] | null = null;

    try {
        const res = await getServiceBySlug(slug);
        service = res.data;
    } catch (_) { }

    if (!service) {
        return (
            <div className="section-pad text-center text-gray-600">
                <h1 className="text-2xl font-bold text-blue-900">Service not found</h1>
                <Link href="/services" className="text-orange-600 font-bold mt-4 inline-block hover:underline">← Back to Services</Link>
            </div>
        );
    }

    const cat = typeof service.category === 'object' ? service.category : null;

    const serviceSchema = {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.title,
        description: service.shortDescription,
        provider: {
            '@type': 'LocalBusiness',
            name: 'ServiceDunia',
            telephone: '+91-98765-43210',
            address: { '@type': 'PostalAddress', addressLocality: 'Macherla', addressRegion: 'Andhra Pradesh' },
        },
        areaServed: 'Macherla, Palnadu',
        offers: { '@type': 'Offer', price: service.price, priceCurrency: 'INR' },
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 section-pad">
                {/* Breadcrumb */}
                <nav className="text-xs text-gray-500 mb-4 font-medium flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
                    <Link href="/" className="hover:text-orange-600 transition-colors">Home</Link>
                    <span className="text-gray-300">/</span>
                    <Link href="/services" className="hover:text-orange-600 transition-colors">Services</Link>
                    <span className="text-gray-300">/</span>
                    <Link href={`/services/${category}`} className="hover:text-orange-600 transition-colors">{cat?.name}</Link>
                    <span className="text-gray-300">/</span>
                    <span className="text-gray-800 font-semibold">{service.title}</span>
                </nav>

                {/* ── HEADER — stacked mobile, side-by-side md+ ── */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="order-2 md:order-1">
                        <span className="inline-block px-3 py-1 text-[11px] font-bold bg-orange-100 text-orange-700 border border-orange-200 rounded-full mb-3 uppercase tracking-widest">
                            {cat?.name}
                        </span>
                        <h1 className="font-black mb-3 text-blue-900 leading-tight">{service.title}</h1>
                        <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-5">{service.shortDescription}</p>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="text-2xl font-black text-blue-900">{service.price}</span>
                            <a href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis" target="_blank" rel="noopener noreferrer" className="gradient-accent text-white px-6 py-3 rounded-xl font-bold hover:shadow-xl transition-all text-sm sm:text-base">
                                WhatsApp Free Diagnosis
                            </a>
                        </div>
                    </div>
                    <div className="relative group h-[200px] sm:h-[280px] md:h-auto order-1 md:order-2">
                        <div className="absolute inset-0 bg-blue-600 rounded-2xl rotate-2 group-hover:rotate-1 transition-transform opacity-10" />
                        <img
                            src={service.image?.secure_url || 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?q=80&w=1000'}
                            alt={service.title}
                            className="w-full h-full object-cover rounded-2xl shadow-md relative z-10 border-4 border-white"
                        />
                    </div>
                </div>

                {/* ── ABOUT ── */}
                {service.description && (
                    <div className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 mb-5">
                        <h2 className="text-lg font-bold mb-2 text-blue-900">About This Service</h2>
                        <p className="text-gray-600 leading-relaxed text-sm sm:text-base">{service.description}</p>
                    </div>
                )}

                {/* ── SERVICE PROCESS ── redesigned: vertical mobile, horizontal desktop ── */}
                <div className="mb-5">
                    <h2 className="text-lg font-bold mb-4 text-blue-900">Our Service Process</h2>

                    {/* Desktop: horizontal stepper */}
                    <div className="hidden sm:block bg-white border border-blue-100 shadow-sm rounded-2xl p-6">
                        <div className="flex items-start relative">
                            {/* connecting line */}
                            <div className="absolute top-5 left-5 right-5 h-px bg-blue-100 z-0" />
                            {steps.map((step, i) => (
                                <div key={step.label} className="flex flex-col items-center flex-1 relative z-10">
                                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-md border-2 border-white">
                                        {i + 1}
                                    </div>
                                    <span className="text-lg mt-2">{step.icon}</span>
                                    <p className="text-center text-xs font-semibold text-gray-700 mt-1 leading-tight">{step.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Mobile: vertical step list */}
                    <div className="sm:hidden bg-white border border-blue-100 shadow-sm rounded-2xl p-4">
                        <div className="flex flex-col">
                            {steps.map((step, i) => (
                                <div key={step.label} className="flex gap-3">
                                    {/* Left: number + connecting line */}
                                    <div className="flex flex-col items-center flex-shrink-0">
                                        <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                                            {i + 1}
                                        </div>
                                        {i < steps.length - 1 && (
                                            <div className="w-px bg-blue-100 flex-1 my-1" style={{ minHeight: '24px' }} />
                                        )}
                                    </div>
                                    {/* Right: content */}
                                    <div className={`flex items-center gap-2 ${i < steps.length - 1 ? 'pb-5' : ''}`}>
                                        <span className="text-base">{step.icon}</span>
                                        <p className="font-semibold text-sm text-gray-800">{step.label}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ── BENEFITS ── */}
                <div className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 mb-6">
                    <h2 className="text-lg font-bold mb-4 text-blue-900">Why Choose Us?</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {benefits.map(b => (
                            <div key={b} className="flex items-start gap-2.5 text-gray-700 text-sm">
                                <span className="flex-shrink-0 w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">✓</span>
                                <span className="leading-tight">{b}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── CTA ── */}
                <div className="text-center p-6 sm:p-8 gradient-accent rounded-2xl shadow-md">
                    <h2 className="font-extrabold mb-2 text-white">Ready to Get Your Device Fixed?</h2>
                    <p className="text-white/90 font-medium mb-5 text-sm sm:text-base">Book now or call us for a free consultation.</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <a href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis" target="_blank" rel="noopener noreferrer" className="bg-white text-orange-600 px-7 py-3.5 rounded-xl font-bold hover:shadow-lg transition-all text-sm sm:text-base">
                            WhatsApp Free Diagnosis
                        </a>
                        <a href="tel:+919876543210" className="border-2 border-white text-white px-7 py-3.5 rounded-xl font-bold hover:bg-white/10 transition-colors text-sm sm:text-base flex items-center justify-center gap-2">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                            </svg>
                            Call Now
                        </a>
                    </div>
                </div>
            </div>
        </>
    );
}
