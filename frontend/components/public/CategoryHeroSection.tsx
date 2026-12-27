import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { resolveAssetUrl, type Category } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { ImageGallery } from './ImageGallery';

export function CategoryHeroSection({ category }: { category: Category }) {
  const images = resolveGalleryImages({
    images: category.images,
    fallbackAlt: `${category.name} at ${BUSINESS_SETTINGS.brandName} ${BUSINESS_SETTINGS.address.city}`,
    resolveUrl: resolveAssetUrl,
  });

  if (images.length === 0) {
    return (
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">{category.name}</h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">{category.description}</p>
      </div>
    );
  }

  return (
    <section className="bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-7 space-y-2 min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-green)]">
          {BUSINESS_SETTINGS.address.city}, {BUSINESS_SETTINGS.address.district}
        </p>
        <h1 className="font-extrabold text-[var(--brand-text)]">{category.name}</h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{category.description}</p>
      </div>
      <div className="lg:col-span-5 min-w-0">
        <ImageGallery
          images={images}
          label={`${category.name} gallery`}
          aspect="card"
          priorityFirst
          sizes="(max-width: 1024px) 100vw, 420px"
        />
      </div>
    </section>
  );
}
