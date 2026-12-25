import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { triggerFrontendRevalidation } = require('../src/services/revalidation.service.js');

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
  } finally {
    process.env.REVALIDATION_SECRET = prevSecret;
    process.env.FRONTEND_REVALIDATE_URL = prevUrl;
  }
});
