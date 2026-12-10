import type { Metadata } from 'next';
import Link from 'next/link';
import { getBlogBySlug, getBlogs } from '@/lib/api';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    try {
        const res = await getBlogBySlug(slug);
        const blog = res.data;
        return { title: blog.seoTitle || blog.title, description: blog.seoDescription || blog.excerpt };
    } catch {
        return { title: 'Blog Post' };
    }
}

export async function generateStaticParams() {
    try {
        const res = await getBlogs();
        return res.data.map(b => ({ slug: b.slug }));
    } catch { return []; }
}

export default async function BlogPostPage({ params }: Props) {
    const { slug } = await params;
    let blog: Awaited<ReturnType<typeof getBlogBySlug>>['data'] | null = null;
    try { blog = (await getBlogBySlug(slug)).data; } catch (_) { }

    if (!blog) return (
        <div className="section-pad text-center text-gray-600">
            <h1 className="text-2xl font-bold text-blue-900">Post not found</h1>
            <Link href="/blog" className="text-orange-600 font-bold mt-4 inline-block hover:underline">← Back to Blog</Link>
        </div>
    );

    return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 section-pad">
            <div className="text-sm text-gray-500 mb-6 font-medium">
                <Link href="/" className="hover:text-orange-600">Home</Link>
                <span className="mx-2">/</span>
                <Link href="/blog" className="hover:text-orange-600">Blog</Link>
                <span className="mx-2">/</span>
                <span className="text-gray-900 font-semibold">{blog.title}</span>
            </div>
            <article>
                <header className="mb-8">
                    <p className="text-sm text-gray-500 mb-2 font-medium">{new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · By {blog.author}</p>
                    <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-tight mb-4 text-blue-900">{blog.title}</h1>
                    {blog.image && (
                        <div className="w-full h-64 sm:h-96 rounded-3xl overflow-hidden mb-8 shadow-sm border border-gray-100">
                            <img src={blog.image.startsWith('http') ? blog.image : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000'}${blog.image}`} alt={blog.title} className="w-full h-full object-cover" />
                        </div>
                    )}
                    {blog.excerpt && <p className="text-gray-600 text-[18px] border-l-4 border-orange-500 pl-4 italic font-medium">{blog.excerpt}</p>}
                </header>
                <div className="prose prose-blue max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap text-[16px]">
                    {blog.content}
                </div>
            </article>
            <div className="mt-12 p-8 gradient-accent rounded-2xl text-center shadow-md">
                <h2 className="text-2xl font-bold mb-2 text-white">Need Tech Help?</h2>
                <p className="text-white/90 mb-6 text-[16px] font-medium">Book a service at ServiceDunia – Free Diagnosis Guaranteed.</p>
                <Link href="/contact" className="bg-white text-orange-600 px-6 py-3 rounded-xl font-bold hover:shadow-lg transition-all inline-block">Contact Us</Link>
            </div>
        </div>
    );
}
