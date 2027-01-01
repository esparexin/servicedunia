import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('AnalyticsScripts excludes /admin, /desk, and /jobsheet routes, avoids GTM+GA4 duplicate loading, and uses resolveAnalyticsConfig', () => {
  const scriptsSrc = readFrontend('components/analytics/AnalyticsScripts.tsx');
  assert.ok(scriptsSrc.includes("pathname.startsWith('/admin')"));
  assert.ok(scriptsSrc.includes("pathname.startsWith('/desk')"));
  assert.ok(scriptsSrc.includes("pathname.startsWith('/jobsheet')"));
  assert.ok(scriptsSrc.includes('resolveAnalyticsConfig'));
  assert.ok(scriptsSrc.includes('isAnalyticsPermitted'));
  assert.ok(scriptsSrc.includes('if (config.gtmId)'));
  assert.ok(scriptsSrc.includes('if (config.ga4MeasurementId)'));
});

test('analytics.ts blocks admin/desk/consent-denied tracking, deduplicates events, and strips PII', () => {
  const analyticsSrc = readFrontend('lib/analytics.ts');
  assert.ok(analyticsSrc.includes("startsWith('/admin')"));
  assert.ok(analyticsSrc.includes("startsWith('/desk')"));
  assert.ok(analyticsSrc.includes('globalPrivacyControl'));
  assert.ok(analyticsSrc.includes('sd_analytics_consent'));
  assert.ok(analyticsSrc.includes('sanitizeEventMetadata'));
  assert.ok(analyticsSrc.includes('[redacted]'));
  assert.ok(analyticsSrc.includes('DEDUP_WINDOW_MS'));
});

test('root layout wires Search Console and Bing Webmaster verification metadata dynamically', () => {
  const layoutSrc = readFrontend('app/layout.tsx');
  assert.ok(layoutSrc.includes('generateMetadata'));
  assert.ok(layoutSrc.includes('gscVerification'));
  assert.ok(layoutSrc.includes('msvalidate.01'));
});

test('public conversion triggers wire WhatsApp, phone, maps, and privacy-safe archive search events', () => {
  const footer = readFrontend('components/Footer.tsx');
  const contact = readFrontend('components/public/ContactView.tsx');
  const location = readFrontend('components/public/LocationDetailView.tsx');
  const mapFrame = readFrontend('components/public/MapEmbedFrame.tsx');
  const archive = readFrontend('components/public/BlogArchiveView.tsx');

  assert.ok(footer.includes('ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK'));
  assert.ok(footer.includes('ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK'));
  assert.ok(contact.includes('ANALYTICS_EVENTS.PHONE_CALL_CLICK'));
  assert.ok(location.includes('ANALYTICS_EVENTS.PHONE_CALL_CLICK'));
  assert.ok(location.includes('ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK'));
  assert.ok(mapFrame.includes('ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK'));
  assert.ok(archive.includes('ANALYTICS_EVENTS.ARCHIVE_SEARCH'));
  assert.ok(!archive.includes('target: query'), 'Archive search analytics must not transmit raw search query strings');
});
