import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SCRIPT = path.join(REPO_ROOT, 'scripts', 'check-line-budget.sh');

function makeFixture(files, baselineContent = '{}') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sd-line-budget-'));
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  if (baselineContent !== null) {
    fs.writeFileSync(path.join(dir, 'scripts', 'line-budget-baseline.json'), baselineContent);
  }
  for (const [rel, lines] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, `${Array.from({ length: lines }, (_, i) => `// line ${i + 1}`).join('\n')}\n`);
  }
  return dir;
}

function runRatchet(fixtureDir) {
  return execFileSync('bash', [SCRIPT], {
    env: { ...process.env, LINE_BUDGET_ROOT: fixtureDir },
    encoding: 'utf-8',
  });
}

function assertFailsWith(fixtureDir, pattern) {
  let failed = false;
  try {
    runRatchet(fixtureDir);
  } catch (err) {
    failed = true;
    const output = `${err.stdout || ''}\n${err.stderr || ''}\n${err.message || ''}`;
    assert.match(output, pattern);
  }
  assert.ok(failed, `Expected line-budget check to fail matching ${pattern}`);
}

test('line-budget: passes when all 5 tiers are at exact limit with empty {} baseline', () => {
  const dir = makeFixture({
    'frontend/app/page.tsx': 100,
    'frontend/components/layout/Shell.tsx': 100,
    'frontend/hooks/useData.ts': 150,
    'frontend/components/Card.tsx': 150,
    'frontend/app/error.tsx': 150,
    'backend/src/controllers/test.controller.js': 200,
    'backend/src/services/test.service.js': 250,
    'packages/contracts/src/index.ts': 250,
  });
  try {
    const out = runRatchet(dir);
    assert.match(out, /Permanent Zero-Baseline Lock: 0 exceptions/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('line-budget: rejects one-line-over violations across every tier', () => {
  const cases = [
    ['frontend/app/page.tsx', 101, /\[page_shell\]/],
    ['frontend/hooks/useData.ts', 151, /\[custom_hook\]/],
    ['frontend/components/Card.tsx', 151, /\[ui_component\]/],
    ['frontend/app/error.tsx', 151, /\[ui_component\]/],
    ['backend/src/controllers/test.controller.js', 201, /\[backend_handler\]/],
    ['backend/src/services/test.service.js', 251, /\[other_source\]/],
  ];
  for (const [rel, lines, pattern] of cases) {
    const dir = makeFixture({ [rel]: lines });
    try {
      assertFailsWith(dir, pattern);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('line-budget: rejects missing, malformed, non-object, and non-empty baseline', () => {
  const missingDir = makeFixture({ 'frontend/app/page.tsx': 10 }, null);
  try {
    assertFailsWith(missingDir, /Missing required Zero-Baseline Lock file/);
  } finally {
    fs.rmSync(missingDir, { recursive: true, force: true });
  }

  const malformedDir = makeFixture({ 'frontend/app/page.tsx': 10 }, '{invalid-json');
  try {
    assertFailsWith(malformedDir, /Invalid JSON/);
  } finally {
    fs.rmSync(malformedDir, { recursive: true, force: true });
  }

  const arrayDir = makeFixture({ 'frontend/app/page.tsx': 10 }, '[]');
  try {
    assertFailsWith(arrayDir, /must be an empty JSON object/);
  } finally {
    fs.rmSync(arrayDir, { recursive: true, force: true });
  }

  const reintroDir = makeFixture(
    { 'frontend/app/page.tsx': 110 },
    JSON.stringify({ 'frontend/app/page.tsx': 110 }),
  );
  try {
    assertFailsWith(reintroDir, /Permanent Zero-Baseline Lock violated/);
  } finally {
    fs.rmSync(reintroDir, { recursive: true, force: true });
  }
});
