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
