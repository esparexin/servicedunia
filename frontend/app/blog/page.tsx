import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { getBlogs, tryFetchPublicList } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isBuildPhase } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { BlogArchiveView } from '@/components/public/BlogArchiveView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { data: blogs } = await tryFetchPublicList(getBlogs);
  const ogImage = blogs.map((b) => pickPrimaryImageUrl(b.images, b.image)).find(Boolean);
  return buildPageMetadata({
    title: 'Knowledge Base, Guides & Tech Blog — ServiceDunia',
    description: 'Search repair guides, troubleshooting articles, and ServiceDunia technical updates in Macherla, Palnadu.',
    path: '/blog',
    ogImage,
  });
}

export default async function BlogPage() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Guides', href: '/blog' }];
  const { data: blogs, unavailable } = await tryFetchPublicList(getBlogs);
  if (unavailable && !isBuildPhase()) noStore();

  const collectionLd = buildCollectionJsonLd({
    name: 'Repair & Troubleshooting Guides', path: '/blog',
    description: 'Practical checks, care tips, and repair guides from ServiceDunia.',
    imageUrls: blogs.slice(0, 6).map((b) => pickPrimaryImageUrl(b.images, b.image)),
  });

  return (
    <div className="bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 section-pad space-y-6">
        <JsonLdScript data={[collectionLd, buildBreadcrumbJsonLd(breadcrumbs)]} />
        <BreadcrumbNav items={breadcrumbs} />
        <header className="max-w-2xl space-y-2">
          <h1 className="font-extrabold text-[var(--brand-text)]">
            Repair &amp; Troubleshooting <span className="text-gradient">Guides</span>
          </h1>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">
            Practical checks, care tips, and repair guides from ServiceDunia.
          </p>
        </header>
        <BlogArchiveView initialBlogs={blogs} unavailable={unavailable} />
      </div>
    </div>
  );
}
