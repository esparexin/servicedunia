import type { Metadata } from 'next';
import Link from 'next/link';
import { getCategories } from '@/lib/api';

export const metadata: Metadata = {
    title: 'All Services',
    description: 'Browse all laptop repair, desktop, CCTV installation, software, and data recovery services in Macherla, Palnadu.',
};

export default async function ServicesPage() {
    let categories: Awaited<ReturnType<typeof getCategories>>['data'] = [];
    try {
        const res = await getCategories();
        categories = res.data;
    } catch (_) { }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad">
            <div className="text-center section-heading">
                <h1 className="font-extrabold mb-2">
                    Our <span className="text-gradient">Services</span>
                </h1>
                <p className="text-gray-600 text-sm sm:text-base max-w-xl mx-auto">
                    Expert tech repair and IT services in Macherla, Palnadu. Click a category to see all services.
                </p>
            </div>

            {/* 2-col mobile, 3-col lg */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                {categories.map(cat => (
                    <Link
                        key={cat._id}
                        href={`/services/${cat.slug}`}
                        className="card-glow group border border-blue-100 rounded-2xl p-4 sm:p-7 flex flex-col gap-2 sm:gap-3 hover:border-orange-200"
                    >
                        <div className="text-3xl sm:text-5xl">{cat.icon}</div>
                        <h2 className="text-[15px] sm:text-[22px] font-bold text-blue-900 group-hover:text-orange-500 transition-colors leading-tight">
                            {cat.name}
                        </h2>
                        <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-2 hidden sm:block">
                            {cat.description}
                        </p>
                        <span className="text-orange-600 text-xs sm:text-sm font-bold mt-auto">
                            Explore →
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
