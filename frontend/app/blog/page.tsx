import type { Metadata } from 'next';
import { getBlogs } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { BlogArchiveView } from '@/components/public/BlogArchiveView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const metadata: Metadata = buildPageMetadata({
  title: 'Knowledge Base, Guides & Tech Blog — ServiceDunia',
  description: 'Search repair guides, troubleshooting articles, and ServiceDunia technical updates in Macherla, Palnadu.',
  path: '/blog',
});

export default async function BlogPage() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Knowledge Base & Blog', href: '/blog' }];
  let blogs: Awaited<ReturnType<typeof getBlogs>>['data'] = [];
  try { blogs = (await getBlogs()).data; } catch { /* empty fallback */ }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="text-center section-heading">
        <h1 className="font-extrabold mb-2 text-slate-900">Knowledge Base &amp; <span className="text-gradient">Guides</span></h1>
        <p className="text-slate-600 text-sm sm:text-base font-medium">
          Search laptop repair tips, troubleshooting guides, and published technical archives.
        </p>
      </div>
      <BlogArchiveView initialBlogs={blogs} />
    </div>
  );
}
