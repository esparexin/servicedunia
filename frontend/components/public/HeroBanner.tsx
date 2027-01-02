import Link from 'next/link';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { ImageGallery } from './ImageGallery';
import { NewYearCelebrationOverlay } from './NewYearCelebrationOverlay';

export function HeroBanner({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const heroImages = resolveGalleryImages({
    images: settings?.heroGallery,
    fallbackAlt: `${biz.brandName} laptop, MacBook, and desktop repair bench in ${biz.address.city}, ${biz.address.district}`,
    resolveUrl: resolveAssetUrl,
  });
  const hasMedia = heroImages.length > 0;

  return (
    <section className="relative overflow-x-clip section-pad sd-hero-surface border-b border-[var(--brand-border)]">
      <NewYearCelebrationOverlay />
      <div className={hasMedia ? 'max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center' : 'max-w-3xl mx-auto px-4 sm:px-6 text-center'}>
        <div className={hasMedia ? 'lg:col-span-6 space-y-3.5 min-w-0 sd-hero-rise' : 'space-y-3.5 sd-hero-rise'}>
          <h1 className="font-extrabold text-[var(--brand-text)]">
            Laptop, MacBook &amp; Desktop Repair in{' '}
            <span className="text-[var(--brand-primary)]">
              {biz.address.city}, {biz.address.district}
            </span>
          </h1>
          <p className={`text-[var(--brand-muted)] text-sm sm:text-lg leading-relaxed ${hasMedia ? 'max-w-xl' : 'max-w-xl mx-auto'}`}>
            Diagnostics, hardware repair, upgrades, and logical data recovery with clear estimates before work begins.
          </p>
          <div className={`flex flex-wrap items-center gap-3 pt-1 ${hasMedia ? '' : 'justify-center'}`}>
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
              placement="hero"
              targetType="whatsapp"
              href={biz.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex touch-manipulation min-h-[44px] bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] px-6 py-3 rounded-lg font-semibold text-base text-white items-center justify-center transition-colors shadow-xs"
            >
              Talk to a Technician
            </TrackedActionLink>
            <Link
              href="/services"
              className={[
                'touch-manipulation min-h-[44px] px-5 py-2.5 rounded-lg font-semibold text-sm sm:text-base',
                'text-[var(--brand-primary)] border border-[var(--brand-border-strong)] bg-white',
                'hover:border-[var(--brand-primary)] inline-flex items-center justify-center transition-colors',
              ].join(' ')}
            >
              Browse Services
            </Link>
            <Link
              href="/quote"
              className={[
                'touch-manipulation min-h-[44px] px-5 py-2.5 rounded-lg font-semibold text-sm sm:text-base',
                'text-[var(--brand-text)] border border-[var(--brand-border-strong)] bg-white',
                'hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] inline-flex items-center justify-center transition-colors',
              ].join(' ')}
            >
              Get Product Quote
            </Link>
          </div>
        </div>

        {hasMedia && (
          <div className="lg:col-span-6 min-w-0">
            <ImageGallery
              images={heroImages}
              label={`${biz.brandName} service center in ${biz.address.city}`}
              aspect="hero"
              priorityFirst
              sizes="(max-width: 1024px) 100vw, 560px"
              className="shadow-[var(--shadow-hero)] rounded-2xl"
            />
          </div>
        )}
      </div>
    </section>
  );
}
