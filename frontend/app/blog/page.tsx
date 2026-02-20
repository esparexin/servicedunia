import type { Metadata } from 'next';
import Link from 'next/link';
import { getBlogs } from '@/lib/api';

export const metadata: Metadata = {
    title: 'Blog',
    description: 'Tech tips, repair guides, and local service news from ServiceDunia in Macherla, Palnadu.',
};

export default async function BlogPage() {
    let blogs: Awaited<ReturnType<typeof getBlogs>>['data'] = [];
    try {
        const res = await getBlogs();
        blogs = res.data;
    } catch (_) { }

    const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad">
            <div className="text-center section-heading">
                <h1 className="font-extrabold mb-2 text-blue-900">
                    Tech <span className="text-gradient">Blog</span>
                </h1>
                <p className="text-gray-600 text-sm sm:text-base font-medium">Tips, guides, and updates from ServiceDunia experts</p>
            </div>

            {blogs.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <div className="text-5xl mb-3">📝</div>
                    <p className="text-lg">No blog posts yet. Check back soon!</p>
                </div>
            ) : (
                /* 2-col mobile, 3-col lg */
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                    {blogs.map(blog => (
                        <Link
                            key={blog._id}
                            href={`/blog/${blog.slug}`}
                            className="card-glow border border-blue-50 rounded-2xl overflow-hidden flex flex-col group hover:border-orange-200"
                        >
                            {/* Thumbnail */}
                            {blog.image ? (
                                <div className="h-28 sm:h-44 overflow-hidden">
                                    <img
                                        src={blog.image.startsWith('http') ? blog.image : `${API_BASE}${blog.image}`}
                                        alt={blog.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                </div>
                            ) : (
                                <div className="bg-gradient-to-br from-blue-50 to-orange-50 h-28 sm:h-44 flex items-center justify-center">
                                    <span className="text-3xl sm:text-5xl">📖</span>
                                </div>
                            )}

                            {/* Content */}
                            <div className="p-3 sm:p-5 flex flex-col gap-1.5 sm:gap-2 flex-1">
                                <p className="text-[10px] sm:text-xs text-gray-400 font-medium">
                                    {new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </p>
                                <h2 className="text-[12px] sm:text-lg font-bold text-blue-900 group-hover:text-orange-500 transition-colors leading-snug line-clamp-2">
                                    {blog.title}
                                </h2>
                                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-2 hidden sm:block">
                                    {blog.excerpt}
                                </p>
                                <span className="text-orange-600 text-[10px] sm:text-sm font-bold mt-auto">Read More →</span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
