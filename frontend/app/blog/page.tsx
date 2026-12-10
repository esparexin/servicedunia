import type { Metadata } from 'next';
import { getBlogs } from '@/lib/api';
import { BreadcrumbNav } from '@/components/ui/Card';
import { BlogArchiveView } from '@/components/public/BlogArchiveView';

export const metadata: Metadata = {
  title: 'Knowledge Base, Guides & Blog',
  description: 'Search repair guides, troubleshooting articles, and ServiceDunia technical updates in Macherla, Palnadu.',
};

export default async function BlogPage() {
  let blogs: Awaited<ReturnType<typeof getBlogs>>['data'] = [];
  try {
    blogs = (await getBlogs()).data;
  } catch {
    // Public API unavailable during static build
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <BreadcrumbNav items={[{ label: 'Home', href: '/' }, { label: 'Knowledge Base & Blog' }]} />
      <div className="text-center section-heading">
        <h1 className="font-extrabold mb-2 text-blue-900">
          Knowledge Base &amp; <span className="text-gradient">Guides</span>
        </h1>
        <p className="text-slate-600 text-sm sm:text-base font-medium">
          Search laptop repair tips, troubleshooting guides, and published technical archives.
        </p>
      </div>
      <BlogArchiveView initialBlogs={blogs} />
    </div>
  );
}
