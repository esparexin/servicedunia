import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SCRIPT = path.join(REPO_ROOT, 'scripts', 'check-line-budget.sh');

function makeFixture(files, baseline = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sd-line-budget-'));
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'scripts', 'line-budget-baseline.json'), JSON.stringify(baseline, null, 2));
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

test('line-budget: passes when all tiers comply or match baseline', () => {
  const dir = makeFixture(
    {
      'frontend/app/page.tsx': 100,
      'frontend/app/admin/page.tsx': 120,
      'frontend/components/Card.tsx': 150,
      'frontend/hooks/useData.ts': 150,
      'backend/src/controllers/test.controller.js': 200,
      'backend/src/services/test.service.js': 250,
    },
    { 'frontend/app/admin/page.tsx': 120 },
  );
  try {
    const out = runRatchet(dir);
    assert.match(out, /\[PASS\]/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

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

test('line-budget: rejects new violation, baselined growth, and stale baseline entry', () => {
  const dirNew = makeFixture({ 'frontend/app/page.tsx': 101 });
  try {
    assertFailsWith(dirNew, /unbaselined file/);
  } finally {
    fs.rmSync(dirNew, { recursive: true, force: true });
  }

  const dirGrew = makeFixture({ 'frontend/app/page.tsx': 121 }, { 'frontend/app/page.tsx': 120 });
  try {
    assertFailsWith(dirGrew, /grew above their recorded line budget/);
  } finally {
    fs.rmSync(dirGrew, { recursive: true, force: true });
  }

  const dirStale = makeFixture({ 'frontend/app/page.tsx': 90 }, { 'frontend/app/page.tsx': 120 });
  try {
    assertFailsWith(dirStale, /stale\/graduated/);
  } finally {
    fs.rmSync(dirStale, { recursive: true, force: true });
  }
});
