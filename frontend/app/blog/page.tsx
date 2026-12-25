import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { getBlogs, tryFetchPublicList } from '@/lib/api';
import { isBuildPhase } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { BlogArchiveView } from '@/components/public/BlogArchiveView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'Knowledge Base, Guides & Tech Blog — ServiceDunia',
  description: 'Search repair guides, troubleshooting articles, and ServiceDunia technical updates in Macherla, Palnadu.',
  path: '/blog',
});

export default async function BlogPage() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Knowledge Base & Blog', href: '/blog' }];
  const { data: blogs, unavailable } = await tryFetchPublicList(getBlogs);
  if (unavailable && !isBuildPhase()) noStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">Knowledge Base &amp; <span className="text-gradient">Guides</span></h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">
          Laptop repair tips, troubleshooting guides, and published technical articles.
        </p>
      </div>
      <BlogArchiveView initialBlogs={blogs} unavailable={unavailable} />
    </div>
  );
}
