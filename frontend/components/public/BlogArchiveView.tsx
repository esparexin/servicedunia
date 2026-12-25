import Link from 'next/link';
import { resolveAssetUrl, type Blog } from '@/lib/api';

const TYPE_LABELS: Record<string, string> = {
  blog: 'Article',
  knowledge_base: 'Knowledge Base',
  troubleshooting: 'Troubleshooting',
};

export function BlogArchiveView({ initialBlogs }: { initialBlogs: Blog[] }) {
  const visibleBlogs = initialBlogs.filter((b) => b.navVisible !== false);
  if (visibleBlogs.length === 0) {
    return (
      <p className="text-center py-10 text-slate-600 text-sm">
        No published articles available yet.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {visibleBlogs.map((blog) => (
        <Link
          key={blog._id}
          href={`/blog/${blog.slug}`}
          className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col group hover:border-[var(--brand-primary)] transition-colors"
        >
          {blog.image && (
            <img
              src={resolveAssetUrl(blog.image)}
              alt={`${blog.title} — ServiceDunia Repair Guide`}
              loading="lazy"
              decoding="async"
              className="w-full h-44 object-cover border-b border-slate-100"
            />
          )}
          <div className="p-5 flex flex-col gap-2 flex-1">
            <span className="text-xs font-semibold text-[var(--brand-primary)]">
              {TYPE_LABELS[blog.contentType || 'blog'] || 'Guide'}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors leading-snug line-clamp-2">
              {blog.title}
            </h2>
            {blog.excerpt && (
              <p className="text-slate-600 text-sm leading-relaxed line-clamp-2">
                {blog.excerpt}
              </p>
            )}
            {blog.tags && blog.tags.length > 0 && (
              <p className="text-xs text-slate-500">
                {blog.tags.slice(0, 3).map((t) => `#${t}`).join(' · ')}
              </p>
            )}
            <span className="text-[var(--brand-primary)] text-xs sm:text-sm font-semibold mt-auto pt-2 group-hover:underline">
              Read Guide →
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
