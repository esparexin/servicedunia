import type { Metadata } from 'next';
import Link from 'next/link';
import { getCategories, getCategoryBySlug, getServices } from '@/lib/api';

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { category } = await params;
    try {
        const res = await getCategoryBySlug(category);
        const cat = res.data;
        return {
            title: `${cat.name} in Macherla`,
            description: `${cat.description} Book online – free diagnosis, no hidden charges.`,
        };
    } catch {
        return { title: 'Category' };
    }
}

export async function generateStaticParams() {
    try {
        const res = await getCategories();
        return res.data.map(c => ({ category: c.slug }));
    } catch {
        return [];
    }
}

export default async function CategoryPage({ params }: Props) {
    const { category } = await params;
    let cat: Awaited<ReturnType<typeof getCategoryBySlug>>['data'] | null = null;
    let services: Awaited<ReturnType<typeof getServices>>['data'] = [];

    try {
        const [catRes] = await Promise.all([
            getCategoryBySlug(category),
            getCategories(),
        ]);
        cat = catRes.data;
        const svcsRes = await getServices(`category=${cat._id}`);
        services = svcsRes.data;
    } catch (_) { }

    if (!cat) {
        return (
            <div className="section-pad text-center text-gray-600">
                <h1 className="text-2xl font-bold text-blue-900">Category not found</h1>
                <Link href="/services" className="text-orange-600 font-bold mt-4 inline-block hover:underline">← Back to Services</Link>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad">
            {/* Breadcrumb */}
            <nav className="text-xs text-gray-500 mb-4 font-medium flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
                <Link href="/" className="hover:text-orange-600 transition-colors">Home</Link>
                <span className="text-gray-300">/</span>
                <Link href="/services" className="hover:text-orange-600 transition-colors">Services</Link>
                <span className="text-gray-300">/</span>
                <span className="text-gray-800 font-semibold">{cat.name}</span>
            </nav>

            <div className="text-center section-heading">
                <div className="text-4xl sm:text-5xl mb-2">{cat.icon}</div>
                <h1 className="font-extrabold mb-2 text-blue-900">{cat.name}</h1>
                <p className="text-gray-600 text-sm sm:text-base max-w-xl mx-auto">{cat.description}</p>
            </div>

            {services.length === 0 ? (
                <p className="text-center text-gray-500 py-10">No services found in this category yet.</p>
            ) : (
                /* 2-col mobile, 3-col lg */
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                    {services.map(svc => (
                        <Link
                            key={svc._id}
                            href={`/services/${category}/${svc.slug}`}
                            className="card-glow border border-blue-100 rounded-2xl p-3.5 sm:p-5 flex flex-col gap-2 sm:gap-3 group hover:border-orange-200"
                        >
                            <h2 className="text-[13px] sm:text-lg font-bold text-blue-900 group-hover:text-orange-500 transition-colors leading-tight line-clamp-2">
                                {svc.title}
                            </h2>
                            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-2 hidden sm:block">
                                {svc.shortDescription}
                            </p>
                            <div className="flex items-center justify-between mt-auto pt-2 sm:pt-3 border-t border-gray-100 group-hover:border-orange-100">
                                <span className="text-orange-600 font-bold text-[11px] sm:text-base">{svc.price}</span>
                                <span className="text-[10px] sm:text-sm text-gray-500 font-medium group-hover:text-orange-600 transition-colors">
                                    View →
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}

            <div className="text-center mt-8">
                <a href="https://wa.me/919876543210?text=Hi%20ServiceDunia%2C%20I%20would%20like%20a%20free%20diagnosis" target="_blank" rel="noopener noreferrer" className="gradient-accent px-7 py-3.5 rounded-xl font-bold text-base hover:shadow-lg transition-all text-white inline-block">
                    WhatsApp Free Diagnosis
                </a>
            </div>
        </div>
    );
}
