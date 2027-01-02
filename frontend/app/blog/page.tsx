import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { EMPTY_PAGINATION, getBlogsPaginated, getPublicBrands, tryFetchPublicList } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isBuildPhase, isNotFoundError } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { BlogArchiveView } from '@/components/public/BlogArchiveView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

type SearchMap = { page?: string; topic?: string; os?: string; brand?: string; symptom?: string; q?: string };
type Props = { searchParams?: Promise<SearchMap> };

async function fetchInitialGuides(pageNum: number) {
  try {
    const res = await getBlogsPaginated({ page: pageNum, limit: 20 });
    return { items: res.data.items || [], pagination: res.data.pagination || EMPTY_PAGINATION, unavailable: false };
  } catch (err) {
    if (isNotFoundError(err)) return { items: [], pagination: EMPTY_PAGINATION, unavailable: false };
    return { items: [], pagination: EMPTY_PAGINATION, unavailable: true };
  }
}

function parsePageNum(raw?: string): number {
  const n = Number.parseInt(raw || '1', 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = searchParams ? await searchParams : {};
  const pageNum = parsePageNum(sp.page);
  const hasFilterQuery = Boolean(sp.topic || sp.os || sp.brand || sp.symptom || sp.q);
  const { items } = await fetchInitialGuides(pageNum);
  const ogImage = items.map((b) => pickPrimaryImageUrl(b.images, b.image)).find(Boolean);
  return buildPageMetadata({
    title: pageNum > 1 ? `Knowledge Base & Guides (Page ${pageNum}) — ServiceDunia` : 'Knowledge Base, Repair Guides & Tech Blog',
    description: 'Search repair guides, troubleshooting articles, and ServiceDunia technical updates in Macherla, Palnadu.',
    path: pageNum > 1 ? `/blog?page=${pageNum}` : '/blog',
    ogImage,
    noIndex: hasFilterQuery || (pageNum > 1 && items.length === 0),
  });
}

export default async function BlogPage({ searchParams }: Props) {
  const sp = searchParams ? await searchParams : {};
  const pageNum = parsePageNum(sp.page);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Guides', href: '/blog' }];
  const [{ items: blogs, pagination, unavailable }, { data: brands }] = await Promise.all([
    fetchInitialGuides(pageNum),
    tryFetchPublicList(getPublicBrands),
  ]);
  if (unavailable && !isBuildPhase()) noStore();

  const collectionLd = buildCollectionJsonLd({
    name: 'Repair & Troubleshooting Guides',
    path: pageNum > 1 ? `/blog?page=${pageNum}` : '/blog',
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
        <BlogArchiveView initialBlogs={blogs} initialPagination={pagination} initialPage={pageNum} brands={brands} unavailable={unavailable} />
      </div>
    </div>
  );
}
