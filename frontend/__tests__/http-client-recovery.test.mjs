import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AppApiError, onStaffSessionExpired, requestJson } from '../lib/http-client.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('requestJson normalizes non-JSON 502 HTML and malformed 200 responses safely', async () => {
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('<html><body>502 Bad Gateway</body></html>', { status: 502 });
    await assert.rejects(
      () => requestJson('/public/services'),
      (err) => err instanceof AppApiError && err.status === 502 && err.code === 'BAD_GATEWAY' && err.retryable === true,
    );

    globalThis.fetch = async () => new Response('not-json', { status: 200 });
    await assert.rejects(
      () => requestJson('/public/services'),
      (err) => err instanceof AppApiError && err.code === 'BAD_GATEWAY' && err.retryable === true,
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('requestJson distinguishes caller cancellation, timeout, and network offline failures', async () => {
  const origFetch = globalThis.fetch;
  try {
    const caller = new AbortController();
    caller.abort();
    await assert.rejects(
      () => requestJson('/admin/services', { signal: caller.signal }),
      (err) =>
        err instanceof AppApiError &&
        err.code === 'REQUEST_CANCELLED' &&
        err.isCancelled === true &&
        err.retryable === false,
    );

    globalThis.fetch = async (_url, init) =>
      new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    await assert.rejects(
      () => requestJson('/admin/services', { timeoutMs: 15 }),
      (err) => err instanceof AppApiError && err.code === 'TIMEOUT' && err.isTimeout === true && err.retryable === true,
    );

    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await assert.rejects(
      () => requestJson('/admin/services'),
      (err) =>
        err instanceof AppApiError &&
        err.code === 'NETWORK_ERROR' &&
        err.isOffline === true &&
        err.retryable === true,
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('requestJson preserves fieldErrors and triggers onStaffSessionExpired on 401 without wiping storage when listener exists', async () => {
  const origFetch = globalThis.fetch;
  const origWindow = globalThis.window;
  let expiredTriggered = false;
  const unsub = onStaffSessionExpired(() => {
    expiredTriggered = true;
  });

  try {
    globalThis.window = {};
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: 'Session expired',
          code: 'UNAUTHORIZED',
          status: 401,
        }),
        { status: 401, headers: { 'X-Request-Id': 'req-401' } },
      );

    await assert.rejects(
      () => requestJson('/admin/job-sheets'),
      (err) => err instanceof AppApiError && err.status === 401 && err.code === 'UNAUTHORIZED' && err.requestId === 'req-401',
    );
    assert.equal(expiredTriggered, true);

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: 'Validation failed',
          code: 'VALIDATION_ERROR',
          status: 400,
          fieldErrors: { phone: 'Enter a valid mobile number' },
        }),
        { status: 400 },
      );
    await assert.rejects(
      () => requestJson('/admin/customers', { method: 'POST', body: '{}' }),
      (err) => err instanceof AppApiError && err.fieldErrors.phone === 'Enter a valid mobile number',
    );
  } finally {
    unsub();
    globalThis.fetch = origFetch;
    globalThis.window = origWindow;
  }
});

test('useAdminAuth clears in-memory drafts on logout/account switch and layouts mount ReAuthModal', () => {
  const authHook = fs.readFileSync(path.join(FRONTEND_ROOT, 'hooks/useAdminAuth.ts'), 'utf-8');
  assert.ok(authHook.includes('inMemoryDrafts = new Map'));
  assert.ok(authHook.includes('clearAllInMemoryDrafts()'));
  assert.ok(!authHook.includes('sessionStorage'));
  assert.ok(!authHook.includes('indexedDB'));

  const adminLayout = fs.readFileSync(path.join(FRONTEND_ROOT, 'app/admin/layout.tsx'), 'utf-8');
  const deskLayout = fs.readFileSync(path.join(FRONTEND_ROOT, 'app/desk/layout.tsx'), 'utf-8');
  assert.ok(adminLayout.includes('ReAuthModal'));
  assert.ok(deskLayout.includes('ReAuthModal'));

  const adminShell = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/admin/AdminShell.tsx'), 'utf-8');
  assert.ok(!adminShell.includes('admin?.name'));
});

test('requestJson with jobsheet audience sanitizes 5xx messages and PublicJobSheetView preserves status=0 transport state', async () => {
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ success: false, error: 'Database connection pool error', code: 'SERVICE_UNAVAILABLE' }), {
        status: 503,
      });
    await assert.rejects(
      () => requestJson('/public/jobsheets/tok-1', { audience: 'jobsheet' }),
      (err) =>
        err instanceof AppApiError &&
        err.status === 503 &&
        err.code === 'SERVICE_UNAVAILABLE' &&
        !err.message.includes('Database connection pool error'),
    );
  } finally {
    globalThis.fetch = origFetch;
  }

  const jobSheetView = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/PublicJobSheetView.tsx'), 'utf-8');
  assert.ok(!jobSheetView.includes('errorStatus || 410'), 'status=0 network error must never coerce to 410');
});

test('requestJson omits Content-Type on bodyless GET requests to avoid CORS preflights', async () => {
  const origFetch = globalThis.fetch;
  const captured = [];
  try {
    globalThis.fetch = async (_url, init) => {
      captured.push(init);
      return new Response(JSON.stringify({ success: true, data: { items: [], total: 0 } }), { status: 200 });
    };
    await requestJson('/public/quote/products');
    await requestJson('/public/quote/guest/cart', { method: 'POST', body: JSON.stringify({ items: [] }) });
    const getHeaders = new Headers(captured[0]?.headers);
    const postHeaders = new Headers(captured[1]?.headers);
    assert.equal(getHeaders.has('Content-Type'), false);
    assert.equal(postHeaders.get('Content-Type'), 'application/json');
  } finally {
    globalThis.fetch = origFetch;
  }
});
