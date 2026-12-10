import type { AnalyticsEventName } from '@servicedunia/contracts';

export interface ConversionEventPayload {
  placement: string;
  target?: string;
  contentType?: string;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

const DEDUP_WINDOW_MS = 800;
const recentEvents = new Map<string, number>();

export function isAnalyticsPermitted(): boolean {
  if (typeof window === 'undefined') return false;
  if (
    window.location.pathname.startsWith('/admin') ||
    window.location.pathname.startsWith('/desk') ||
    window.location.pathname.startsWith('/jobsheet')
  ) {
    return false;
  }
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
  if (gpc) return false;
  return window.localStorage.getItem('sd_analytics_consent') !== 'denied';
}

export function sanitizeEventMetadata(payload: ConversionEventPayload): Record<string, string> {
  const clean = (val: string) =>
    val
      .replace(/\+?\d[\d\s-]{6,}/g, '[redacted]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
      .trim()
      .slice(0, 64);

  const out: Record<string, string> = { placement: clean(payload.placement) };
  if (payload.target) out.target = clean(payload.target);
  if (payload.contentType) out.content_type = clean(payload.contentType);
  return out;
}

export function trackConversionEvent(eventName: AnalyticsEventName, payload: ConversionEventPayload): boolean {
  if (!isAnalyticsPermitted()) return false;

  const dedupKey = `${eventName}:${payload.placement}:${payload.target || ''}`;
  const now = Date.now();
  const prev = recentEvents.get(dedupKey);
  if (prev && now - prev < DEDUP_WINDOW_MS) {
    return false;
  }
  recentEvents.set(dedupKey, now);

  const sanitized = sanitizeEventMetadata(payload);
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...sanitized });
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, sanitized);
  }
  return true;
}
