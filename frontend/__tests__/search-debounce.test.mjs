import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SEARCH_DEBOUNCE_MS } from '../hooks/useDebouncedValue.ts';
import { AppApiError, requestJson } from '../lib/http-client.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('search debounce interval is centralized in useDebouncedValue without duplicates', () => {
  assert.equal(SEARCH_DEBOUNCE_MS, 250);

  const paginatedSrc = readFrontend('hooks/usePaginatedQuery.ts');
  assert.ok(paginatedSrc.includes('SEARCH_DEBOUNCE_MS'), 'usePaginatedQuery must import SEARCH_DEBOUNCE_MS');
  assert.ok(!paginatedSrc.includes('debounceMs = 250'), 'usePaginatedQuery must not hardcode 250ms');

  const intakeSrc = readFrontend('components/admin/JobSheetIntakePanel.tsx');
  assert.ok(intakeSrc.includes('useDebouncedValue(customerQuery.trim())'), 'JobSheetIntakePanel must rely on centralized SEARCH_DEBOUNCE_MS');
  assert.ok(!intakeSrc.includes(', 250)'), 'JobSheetIntakePanel must not hardcode 250ms debounce');
});

test('usePaginatedQuery commits debounced query and resets page atomically to avoid double-fetch', () => {
  const src = readFrontend('hooks/usePaginatedQuery.ts');
  assert.ok(src.includes('commitDebouncedSearch'), 'usePaginatedQuery must expose atomic commitDebouncedSearch transition');
  assert.ok(
    !src.includes('setQueryState(next);\n    setPage(1);'),
    'setQuery must not reset page before debounce settles (prevents extra request with stale query)',
  );

  for (const rel of [
    'components/admin/JobSheetListPanel.tsx',
    'components/admin/CustomerManagerPanel.tsx',
  ]) {
    assert.ok(readFrontend(rel).includes('pq.resetAll'), `${rel} Clear button must use atomic pq.resetAll()`);
  }
});

test('useAsyncResource and search APIs wire AbortController and ignore cancelled stale responses', async () => {
  const asyncHookSrc = readFrontend('hooks/useAsyncResource.ts');
  assert.ok(asyncHookSrc.includes('new AbortController()'), 'useAsyncResource must create an AbortController per effect run');
  assert.ok(asyncHookSrc.includes('controller.abort()'), 'useAsyncResource must abort obsolete requests on cleanup');
  assert.ok(asyncHookSrc.includes('isRequestAbortError'), 'useAsyncResource must suppress aborted request errors');
  assert.ok(asyncHookSrc.includes('initialLoading'), 'useAsyncResource must expose initialLoading to avoid unmounting tables on search');

  const apiSrc = readFrontend('lib/api.ts');
  const opsSrc = readFrontend('lib/operations-api.ts');
  for (const fn of ['adminGetRequests', 'adminGetCategories', 'adminGetServices', 'adminGetBlogs', 'adminGetUsers']) {
    assert.ok(apiSrc.includes(`${fn}`) && apiSrc.includes('signal?: AbortSignal'), `${fn} must accept AbortSignal`);
  }
  for (const fn of ['adminSearchCustomers', 'adminListDevices', 'adminListJobSheets', 'adminListBrands']) {
    assert.ok(opsSrc.includes(`${fn}`) && opsSrc.includes('signal?: AbortSignal'), `${fn} must accept AbortSignal`);
  }

  for (const rel of [
    'components/admin/JobSheetListPanel.tsx',
    'components/admin/JobSheetIntakePanel.tsx',
    'components/admin/CustomerManagerPanel.tsx',
    'components/desk/BrandManagerSection.tsx',
    'components/admin/AdminUserManagerPanel.tsx',
    'components/admin/BlogManagerPanel.tsx',
    'components/admin/ServiceManagerPanel.tsx',
    'components/admin/CategoryManagerPanel.tsx',
    'components/admin/InquiriesManagerPanel.tsx',
  ]) {
    const src = readFrontend(rel);
    assert.ok(src.includes('(signal) =>') || src.includes('async (signal) =>'), `${rel} must forward AbortSignal`);
  }

  // Verify live mid-flight AbortController cancellation rejects with REQUEST_CANCELLED so newer results win
  const origFetch = globalThis.fetch;
  try {
    let seenSignal = null;
    globalThis.fetch = async (_url, init) =>
      new Promise((_resolve, reject) => {
        seenSignal = init.signal;
        init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    const controller = new AbortController();
    const pending = requestJson('/admin/customers?q=old', { signal: controller.signal });
    setTimeout(() => controller.abort(), 5);
    await assert.rejects(
      () => pending,
      (err) => err instanceof AppApiError && err.code === 'REQUEST_CANCELLED' && err.isCancelled === true,
    );
    assert.ok(seenSignal?.aborted, 'Abort signal must propagate to underlying fetch');
  } finally {
    globalThis.fetch = origFetch;
  }
});
