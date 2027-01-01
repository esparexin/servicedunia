'use client';

import { useState } from 'react';
import { ANALYTICS_EVENTS, isTrustedGoogleMapsEmbedUrl } from '@servicedunia/contracts';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

type MapEmbedFrameProps = {
  title: string;
  embedUrl: string;
  fallbackAddress: string;
  directionsUrl: string;
};

/** Responsive Google Maps embed with zero-CLS loading shimmer and graceful offline/error fallback. */
export function MapEmbedFrame({ title, embedUrl, fallbackAddress, directionsUrl }: MapEmbedFrameProps) {
  const cleanUrl = embedUrl.trim();
  const isEmbeddable = Boolean(cleanUrl) && isTrustedGoogleMapsEmbedUrl(cleanUrl);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(isEmbeddable ? 'loading' : 'error');

  if (status === 'error' || !isEmbeddable) {
    return (
      <div
        role="region"
        aria-label={title}
        className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-primary-light)] p-5 aspect-video sm:aspect-[16/10] flex flex-col items-start justify-center gap-2.5"
      >
        <p className="text-sm font-semibold text-[var(--brand-text)]">Map preview unavailable</p>
        <p className="text-xs sm:text-sm text-[var(--brand-muted)] leading-relaxed">{fallbackAddress}</p>
        <TrackedActionLink
          eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK}
          placement="map_fallback"
          targetType="google_maps"
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--brand-primary)] hover:underline"
        >
          Open location in Google Maps →
        </TrackedActionLink>
      </div>
    );
  }

  return (
    <div className="relative rounded-xl overflow-hidden border border-[var(--brand-border)] aspect-video sm:aspect-[16/10] bg-[var(--brand-primary-light)]">
      {status === 'loading' && (
        <div className="absolute inset-0 sd-skeleton flex items-center justify-center px-4 text-center" aria-hidden="true">
          <span className="text-xs font-medium text-[var(--brand-muted)] bg-white/85 px-3 py-1.5 rounded-full border border-[var(--brand-border)]">
            Loading map…
          </span>
        </div>
      )}
      <iframe
        title={title}
        src={cleanUrl}
        loading="lazy"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={`relative w-full h-full border-0 transition-opacity duration-300 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
