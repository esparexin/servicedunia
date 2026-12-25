import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getBlogBySlug, getBlogs, getPublicSettings, getServices, resolveAssetUrl } from '@/lib/api';
import { isNotFoundError } from '@/lib/public-cache';
import { buildArticleJsonLd, buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { matchRelatedServices } from '@/lib/relatedServices';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { FaqSection } from '@/components/public/FaqSection';
import { GuideContentRenderer } from '@/components/public/GuideContentRenderer';
import { RelatedServicesSection } from '@/components/public/RelatedServicesSection';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const dynamic = 'force-dynamic';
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
      canonicalUrl: blog.seo?.canonicalUrl,
      keywords: blog.tags?.length ? blog.tags : blog.seo?.keywords,
      ogImage: blog.image,
      noIndex: isHidden,
    });
  } catch (err) {
    if (isNotFoundError(err)) return buildPageMetadata({ title: 'Article Not Found', description: 'Article not found.', path: `/blog/${slug}`, noIndex: true });
    return buildPageMetadata({ title: `${slug.replace(/-/g, ' ')}`, description: 'ServiceDunia repair guide.', path: `/blog/${slug}` });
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
  const sideDataPromise = Promise.all([getPublicSettings(), getServices().catch(() => ({ data: [] }))]);
  let blog: Awaited<ReturnType<typeof getBlogBySlug>>['data'] | null = null;
  try { blog = (await getBlogBySlug(slug)).data; } catch (err) { if (isNotFoundError(err)) notFound(); throw err; }
  const [settings, servicesRes] = await sideDataPromise;
  const isPublished = blog && (blog.status ? blog.status === 'PUBLISHED' : blog.isPublished !== false);
  if (!blog || !isPublished) notFound();
  const relatedServices = matchRelatedServices(servicesRes.data || [], blog);
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Knowledge Base & Blog', href: '/blog' }, { label: blog.title, href: `/blog/${slug}` }];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 section-pad space-y-6 sm:space-y-8">
      <JsonLdScript data={[buildArticleJsonLd(blog, settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(blog.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <article className="bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-7 space-y-5">
        <header className="space-y-3 border-b border-[var(--brand-border)] pb-4">
          <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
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
          {blog.image && (
            <img
              src={resolveAssetUrl(blog.image)}
              alt={blog.imageAlt?.trim() || `${blog.title} inspection at ${biz.brandName} ${biz.address.city}`}
              className="w-full max-h-96 object-cover rounded-xl"
            />
          )}
          {blog.excerpt && <p className="text-slate-700 text-sm sm:text-base border-l-4 border-[var(--brand-green)] pl-4 font-medium">{blog.excerpt}</p>}
        </header>
        <GuideContentRenderer quickAnswer={blog.quickAnswer} content={blog.content} />
      </article>
      <FaqSection items={blog.faqItems} />
      <RelatedServicesSection services={relatedServices} city={biz.address.city} />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm pt-2">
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
