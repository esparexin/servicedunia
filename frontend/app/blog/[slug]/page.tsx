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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={[buildArticleJsonLd(blog, settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(blog.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <article className="max-w-3xl space-y-6">
        <header className="space-y-3">
          <p className="text-sm text-[var(--brand-muted)]">
            {new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            {blog.updatedAt && blog.updatedAt !== blog.createdAt && ` · Updated ${new Date(blog.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
            {` · By ${blog.author}`}
          </p>
          <h1 className="font-extrabold leading-tight text-[var(--brand-text)]">{blog.title}</h1>
          {blog.tags && blog.tags.length > 0 && (
            <p aria-label="Article tags" className="text-xs text-[var(--brand-muted)]">
              {blog.tags.map((tag) => `#${tag}`).join(' · ')}
            </p>
          )}
          {blog.image && <img src={resolveAssetUrl(blog.image)} alt={blog.title} className="w-full max-h-96 object-cover rounded-xl" />}
          {blog.excerpt && <p className="text-slate-700 text-base sm:text-lg border-l-4 border-[var(--brand-green)] pl-4 font-medium">{blog.excerpt}</p>}
        </header>
        <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed whitespace-pre-wrap text-base">{blog.content}</div>
        {blog.faqItems && blog.faqItems.length > 0 && (
          <section className="border-t border-[var(--brand-border)] pt-6">
            <h2 className="text-lg font-bold text-[var(--brand-text)] mb-3">Frequently Asked Questions</h2>
            <div className="divide-y divide-[var(--brand-border)] border-y border-[var(--brand-border)]">
              {blog.faqItems.map((faq) => (
                <details key={faq.question} className="py-3.5">
                  <summary className="font-semibold text-[var(--brand-text)] cursor-pointer text-sm sm:text-base">{faq.question}</summary>
                  <p className="text-[var(--brand-muted)] text-sm mt-2">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </article>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-[var(--brand-border)] pt-4 max-w-3xl">
        <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">
          Explore Repair &amp; IT Services →
        </Link>
        <Link href="/blog" className="text-[var(--brand-muted)] hover:text-[var(--brand-primary)] hover:underline">
          All Knowledge Base Guides
        </Link>
      </div>
      <DiagnosisCtaBanner settings={settings} contained title="Need Technical Help?" />
    </div>
  );
}
