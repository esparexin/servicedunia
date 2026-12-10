import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlogBySlug, getBlogs, getPublicSettings, resolveAssetUrl } from '@/lib/api';
import { buildArticleJsonLd, buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const blog = (await getBlogBySlug(slug)).data;
    const isHidden = blog.status ? blog.status !== 'PUBLISHED' : blog.isPublished === false;
    return buildPageMetadata({
      title: blog.seoTitle || blog.seo?.metaTitle || blog.title,
      description: blog.seoDescription || blog.seo?.metaDescription || blog.excerpt || blog.title,
      path: `/blog/${slug}`,
      keywords: blog.tags?.length ? blog.tags : blog.seo?.keywords,
      ogImage: blog.image,
      noIndex: isHidden,
    });
  } catch {
    return buildPageMetadata({ title: 'Article Not Found', description: 'Article not found.', path: `/blog/${slug}`, noIndex: true });
  }
}

export async function generateStaticParams() {
  try {
    return (await getBlogs()).data.map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const settings = await getPublicSettings();
  let blog: Awaited<ReturnType<typeof getBlogBySlug>>['data'] | null = null;
  try { blog = (await getBlogBySlug(slug)).data; } catch { notFound(); }
  const isPublished = blog && (blog.status ? blog.status === 'PUBLISHED' : blog.isPublished !== false);
  if (!blog || !isPublished) notFound();

  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Knowledge Base & Blog', href: '/blog' }, { label: blog.title, href: `/blog/${slug}` }];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={[buildArticleJsonLd(blog, settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(blog.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <article className="space-y-6">
        <header className="space-y-3">
          <p className="text-sm text-slate-500 font-medium">
            {new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            {blog.updatedAt && blog.updatedAt !== blog.createdAt && ` · Updated ${new Date(blog.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
            {` · By ${blog.author}`}
          </p>
          <h1 className="font-extrabold leading-tight text-slate-900">{blog.title}</h1>
          {blog.tags && blog.tags.length > 0 && (
            <ul aria-label="Article tags" className="flex flex-wrap gap-2">
              {blog.tags.map((tag) => (
                <li key={tag} className="text-xs font-semibold text-[var(--brand-primary)] bg-[#EFF6FF] border border-blue-200 px-2.5 py-0.5 rounded-md">
                  #{tag}
                </li>
              ))}
            </ul>
          )}
          {blog.image && <img src={resolveAssetUrl(blog.image)} alt={blog.title} className="w-full max-h-96 object-cover rounded-xl border border-slate-200" />}
          {blog.excerpt && <p className="text-slate-700 text-base sm:text-lg border-l-4 border-[var(--brand-green)] pl-4 font-medium">{blog.excerpt}</p>}
        </header>
        <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed whitespace-pre-wrap text-base">{blog.content}</div>
        {blog.faqItems && blog.faqItems.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Frequently Asked Questions</h2>
            {blog.faqItems.map((faq) => (
              <details key={faq.question} className="border border-slate-200 rounded-xl p-3">
                <summary className="font-semibold text-slate-900 cursor-pointer text-sm sm:text-base">{faq.question}</summary>
                <p className="text-slate-600 text-sm mt-2">{faq.answer}</p>
              </details>
            ))}
          </section>
        )}
      </article>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-slate-200 pt-4">
        <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">
          Explore Repair &amp; IT Services
        </Link>
        <Link href="/blog" className="font-semibold text-slate-700 hover:underline">
          All Knowledge Base Guides
        </Link>
      </div>
      <DiagnosisCtaBanner settings={settings} contained title="Need Technical Help?" />
    </div>
  );
}
