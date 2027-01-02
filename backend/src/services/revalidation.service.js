const { normalizeConfiguredSiteUrl } = require('@servicedunia/contracts');

const DEFAULT_REVALIDATE_TIMEOUT_MS = 2000;
let missingConfigWarned = false;

function resolveRevalidateEndpoint() {
  const explicit = (process.env.FRONTEND_REVALIDATE_URL || '').trim();
  if (explicit && /^https?:\/\//i.test(explicit)) {
    return normalizeConfiguredSiteUrl(explicit, explicit);
  }
  const origin = normalizeConfiguredSiteUrl(process.env.PUBLIC_APP_ORIGIN, '');
  return origin ? `${origin}/api/revalidate` : '';
}

/**
 * Notify Next.js to purge LKG/ISR cache on CMS publication, edit, or settings changes.
 * Runs non-blocking and safely no-ops in test environments while logging unconfigured non-test environments.
 */
function triggerFrontendRevalidation(paths = [], options = {}) {
  if (process.env.NODE_ENV === 'test' && !options.force) return;
  const secret = (process.env.REVALIDATION_SECRET || '').trim();
  const endpoint = (options.endpoint || resolveRevalidateEndpoint()).trim();
  if (!secret || !/^https?:\/\//i.test(endpoint)) {
    if (!missingConfigWarned && !options.silent && process.env.NODE_ENV !== 'test') {
      missingConfigWarned = true;
      console.warn('[revalidation] Skipped: REVALIDATION_SECRET or FRONTEND_REVALIDATE_URL/PUBLIC_APP_ORIGIN is not configured');
    }
    return;
  }

  const cleanPaths = Array.from(
    new Set(
      (Array.isArray(paths) ? paths : []).filter((p) => typeof p === 'string' && p.startsWith('/')),
    ),
  );

  const doFetch = options.fetcher || fetch;
  void Promise.resolve(
    doFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ paths: cleanPaths, storefront: options.storefront }),
      signal: AbortSignal.timeout(DEFAULT_REVALIDATE_TIMEOUT_MS),
    }),
  )
    .then((res) => {
      if (res && !res.ok && !options.silent) {
        console.warn(`[revalidation] Frontend responded with HTTP ${res.status}`);
      }
    })
    .catch((err) => {
      if (!options.silent) {
        console.warn('[revalidation] Frontend cache purge failed:', err?.message || 'unknown error');
      }
    });
}

module.exports = { resolveRevalidateEndpoint, triggerFrontendRevalidation };
