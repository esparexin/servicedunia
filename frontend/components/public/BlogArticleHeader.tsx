import { resolveAssetUrl, type Blog } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { ImageGallery } from './ImageGallery';

export function BlogArticleHeader({ blog, city }: { blog: Blog; city: string }) {
  const images = resolveGalleryImages({
    images: blog.images,
    legacyUrl: blog.image,
    legacyAlt: blog.imageAlt,
    fallbackAlt: `${blog.title} inspection at ServiceDunia ${city}`,
    resolveUrl: resolveAssetUrl,
  });

  return (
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
      {images.length > 0 && (
        <ImageGallery
          images={images}
          label={blog.title}
          aspect="feature"
          priorityFirst
          sizes="(max-width: 896px) 100vw, 800px"
        />
      )}
      {blog.excerpt && (
        <p className="text-slate-700 text-sm sm:text-base border-l-4 border-[var(--brand-green)] pl-4 font-medium">
          {blog.excerpt}
        </p>
      )}
    </header>
  );
}
