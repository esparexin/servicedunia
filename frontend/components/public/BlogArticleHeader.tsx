import { SAFETY_SCOPE_LABELS } from '@servicedunia/contracts';
import { resolveAssetUrl, type Blog } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { ImageGallery } from './ImageGallery';

const TYPE_LABELS: Record<string, string> = {
  blog: 'Article',
  knowledge_base: 'Knowledge Base',
  troubleshooting: 'Troubleshooting',
};

export function BlogArticleHeader({ blog, city }: { blog: Blog; city: string }) {
  const images = resolveGalleryImages({
    images: blog.images,
    legacyUrl: blog.image,
    legacyAlt: blog.imageAlt,
    fallbackAlt: `${blog.title} inspection at ServiceDunia ${city}`,
    resolveUrl: resolveAssetUrl,
  });
  const hasUpdated = Boolean(blog.updatedAt && blog.updatedAt !== blog.createdAt);

  return (
    <header className="space-y-3 border-b border-[var(--brand-border)] pb-5">
      <p className="text-xs sm:text-sm text-[var(--brand-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold text-[var(--brand-primary)]">
          {TYPE_LABELS[blog.contentType || 'blog'] || 'Guide'}
        </span>
        {blog.safetyScope && (
          <>
            <span aria-hidden="true">·</span>
            <span>{SAFETY_SCOPE_LABELS[blog.safetyScope] || blog.safetyScope}</span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <time dateTime={blog.createdAt}>
          {new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        </time>
        {hasUpdated && blog.updatedAt && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Updated{' '}
              <time dateTime={blog.updatedAt}>
                {new Date(blog.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </time>
            </span>
          </>
        )}
        {blog.lastVerifiedAt && (
          <>
            <span aria-hidden="true">·</span>
            <span>Verified {new Date(blog.lastVerifiedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>By {blog.author}</span>
        {blog.reviewedBy && (
          <>
            <span aria-hidden="true">·</span>
            <span>Reviewed by {blog.reviewedBy}</span>
          </>
        )}
      </p>

      <h1 className="font-extrabold leading-tight text-[var(--brand-text)] text-balance">{blog.title}</h1>

      {blog.excerpt && (
        <p className="text-[var(--brand-muted)] text-base sm:text-lg leading-relaxed text-pretty">
          {blog.excerpt}
        </p>
      )}

      {images.length > 0 && (
        <div className="pt-2">
          <ImageGallery
            images={images}
            label={blog.title}
            aspect="feature"
            priorityFirst
            sizes="(max-width: 768px) 100vw, 720px"
          />
        </div>
      )}
    </header>
  );
}
