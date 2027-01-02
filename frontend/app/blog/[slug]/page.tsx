import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getBlogBySlug, getBlogs, getPublicSettings, getServices } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isNotFoundError } from '@/lib/public-cache';
import { buildArticleJsonLd, buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { matchRelatedGuidesForArticle, matchRelatedServices } from '@/lib/relatedServices';
import { BreadcrumbNav } from '@/components/ui/Card';
import { BlogArticleHeader } from '@/components/public/BlogArticleHeader';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { FaqSection } from '@/components/public/FaqSection';
import { GuideContentRenderer } from '@/components/public/GuideContentRenderer';
import { RelatedGuidesSection } from '@/components/public/RelatedGuidesSection';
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
      ogImage: pickPrimaryImageUrl(blog.images, blog.image),
      ogType: 'article',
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
  const sideDataPromise = Promise.all([getPublicSettings(), getServices().catch(() => ({ data: [] })), getBlogs().catch(() => ({ data: [] }))]);
  let blog: Awaited<ReturnType<typeof getBlogBySlug>>['data'] | null = null;
  try { blog = (await getBlogBySlug(slug)).data; } catch (err) { if (isNotFoundError(err)) notFound(); throw err; }
  const [settings, servicesRes, blogsRes] = await sideDataPromise;
  const isPublished = blog && (blog.status ? blog.status === 'PUBLISHED' : blog.isPublished !== false);
  if (!blog || !isPublished) notFound();

  const relatedServices = matchRelatedServices(servicesRes.data || [], blog);
  const relatedGuides = matchRelatedGuidesForArticle(blogsRes.data || [], blog, 3);
  const isCctvGuide = (blog.tags || []).some((t) => ['cctv', 'cctv-service', 'dvr', 'nvr', 'poe', 'smps', 'surveillance'].includes(t.toLowerCase()));
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Guides', href: '/blog' }, { label: blog.title, href: `/blog/${slug}` }];

  return (
    <div className="bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 section-pad space-y-8">
        <JsonLdScript data={[buildArticleJsonLd(blog, settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(blog.faqItems)]} />
        <BreadcrumbNav items={breadcrumbs} />
        <article className="space-y-6">
          <BlogArticleHeader blog={blog} city={biz.address.city} />
          <GuideContentRenderer quickAnswer={blog.quickAnswer} dataPreservationNotice={blog.dataPreservationNotice} verificationSources={blog.verificationSources} content={blog.content} />
        </article>
        <FaqSection items={blog.faqItems} />
        <RelatedServicesSection services={relatedServices} city={biz.address.city} />
        <RelatedGuidesSection guides={relatedGuides} title="Related Guides" headingId="article-related-guides" />
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-[var(--brand-border)] pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/services" className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline">
              Explore Repair Services →
            </Link>
            {isCctvGuide && (
              <Link href="/quote?category=cctv-cameras" className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline">
                CCTV Smart Quote →
              </Link>
            )}
          </div>
          <Link href="/blog" className="min-h-[44px] inline-flex items-center text-[var(--brand-muted)] hover:text-[var(--brand-primary)] hover:underline">
            All Guides
          </Link>
        </div>
        <DiagnosisCtaBanner settings={settings} contained title="Need Technical Help?" />
      </div>
    </div>
  );
}
