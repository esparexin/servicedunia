import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { resolveRevalidateEndpoint, triggerFrontendRevalidation } = require('../src/services/revalidation.service.js');

test('resolveRevalidateEndpoint normalizes legacy apex URLs to canonical www origin and preserves localhost', () => {
  const prevUrl = process.env.FRONTEND_REVALIDATE_URL;
  const prevOrigin = process.env.PUBLIC_APP_ORIGIN;
  try {
    process.env.FRONTEND_REVALIDATE_URL = 'https://servicedunia.com/api/revalidate';
    assert.equal(resolveRevalidateEndpoint(), 'https://www.servicedunia.com/api/revalidate');

    process.env.FRONTEND_REVALIDATE_URL = 'https://www.servicedunia.com/api/revalidate';
    assert.equal(resolveRevalidateEndpoint(), 'https://www.servicedunia.com/api/revalidate');

    delete process.env.FRONTEND_REVALIDATE_URL;
    process.env.PUBLIC_APP_ORIGIN = 'http://localhost:3000/';
    assert.equal(resolveRevalidateEndpoint(), 'http://localhost:3000/api/revalidate');

    process.env.PUBLIC_APP_ORIGIN = 'https://servicedunia.com/';
    assert.equal(resolveRevalidateEndpoint(), 'https://www.servicedunia.com/api/revalidate');
  } finally {
    if (prevUrl === undefined) delete process.env.FRONTEND_REVALIDATE_URL;
    else process.env.FRONTEND_REVALIDATE_URL = prevUrl;
    if (prevOrigin === undefined) delete process.env.PUBLIC_APP_ORIGIN;
    else process.env.PUBLIC_APP_ORIGIN = prevOrigin;
  }
});

test('triggerFrontendRevalidation no-ops safely when unconfigured and posts deduplicated paths when forced', async () => {
  let calls = 0;
  triggerFrontendRevalidation(['/services'], {
    fetcher: async () => {
      calls += 1;
      return new Response('{}', { status: 200 });
    },
  });
  assert.equal(calls, 0, 'Should skip in test mode when force is false');

  const prevSecret = process.env.REVALIDATION_SECRET;
  const prevUrl = process.env.FRONTEND_REVALIDATE_URL;
  process.env.REVALIDATION_SECRET = 'test-secret-123';
  process.env.FRONTEND_REVALIDATE_URL = 'http://localhost:3000/api/revalidate';

  let captured = null;
  try {
    triggerFrontendRevalidation(['/services', '/services', 'invalid-no-slash', '/blog'], {
      force: true,
      silent: true,
      fetcher: async (url, init) => {
        captured = { url, init };
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(captured.url, 'http://localhost:3000/api/revalidate');
    assert.equal(captured.init.headers['x-revalidate-secret'], 'test-secret-123');
    assert.deepEqual(JSON.parse(captured.init.body), { paths: ['/services', '/blog'] });

    // Failed revalidation (5xx or network error) must remain non-blocking and observable
    const origWarn = console.warn;
    const warnings = [];
    console.warn = (...args) => warnings.push(args.join(' '));
    try {
      triggerFrontendRevalidation(['/quote'], {
        force: true,
        fetcher: async () => new Response('fail', { status: 503 }),
      });
      triggerFrontendRevalidation(['/quote'], {
        force: true,
        fetcher: async () => {
          throw new Error('ECONNREFUSED');
        },
      });
      await new Promise((r) => setTimeout(r, 15));
      assert.ok(warnings.some((w) => w.includes('HTTP 503')));
      assert.ok(warnings.some((w) => w.includes('ECONNREFUSED')));
    } finally {
      console.warn = origWarn;
    }
  } finally {
    process.env.REVALIDATION_SECRET = prevSecret;
    process.env.FRONTEND_REVALIDATE_URL = prevUrl;
  }
});
