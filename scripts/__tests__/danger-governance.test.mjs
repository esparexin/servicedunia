import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { evaluatePrGovernance } = require('../governance-pr-checks.cjs');

function body(overrides = {}) {
  const f = {
    scope: 'Establish governance foundation',
    classification: 'GOVERNANCE FOUNDATION',
    impact: 'NONE',
    before: 'No automated governance gates existed.',
    after: 'Line-budget ratchet, hygiene, CI, and DangerJS gates enforced.',
    evidence: 'AGENTS.md, ARCHITECTURE.md, REQUIREMENTS.md.',
    checksRun: 'npm run line-budget, npm run hygiene, npm run test, npm run build',
    mockedVsReal: 'Mocked DangerJS unit tests + real bash ratchet fixture tests.',
    implApproval: 'Explicit owner scope approval recorded for SD-01.',
    reqApproval: 'N/A — governance foundation only (Impact: NONE)',
    finalAcceptance: 'Pending (AWAITING OWNER ACCEPTANCE)',
    mergeAuth: 'Pending explicit owner authorization',
    deployAuth: 'Pending explicit owner authorization',
    risks: 'Requires branch protection rules activation on GitHub.',
    ...overrides,
  };
  return [
    '## Approved Task Scope', `- **Task / PR Scope**: ${f.scope}`,
    '## Finding Classification', `- **Classification**: ${f.classification}`,
    '## Business Behavior Impact', `- **Impact**: ${f.impact}`,
    '## Before-and-After Behavior', `- **Before**: ${f.before}`, `- **After**: ${f.after}`,
    '## Business Requirement Evidence', `- **Evidence**: ${f.evidence}`,
    '## Verification Results', `- **Checks Run**: ${f.checksRun}`, `- **Mocked vs Real Integration Testing**: ${f.mockedVsReal}`,
    '## Approval & Authorization References',
    `- **Owner Implementation Approval**: ${f.implApproval}`,
    `- **Business Requirement Approval**: ${f.reqApproval}`,
    `- **Final Owner Acceptance**: ${f.finalAcceptance}`,
    `- **Merge Authorization**: ${f.mergeAuth}`,
    `- **Deployment Authorization**: ${f.deployAuth}`,
    '## Remaining Risks & Limitations', `- **Risks / Limitations**: ${f.risks}`,
  ].join('\n');
}

const basePr = (over = {}) => ({
  body: body(),
  additions: 20,
  deletions: 5,
  userLogin: 'contributor-agent',
  headSha: 'abc1234',
  ...over,
});

const baseGit = (over = {}) => ({
  modifiedFiles: ['backend/src/services/booking.service.js', 'backend/__tests__/booking.test.mjs'],
  createdFiles: [],
  deletedFiles: [],
  baselineIncreased: false,
  ...over,
});

test('positive: contributor PR with owner approval passes', () => {
  const res = evaluatePrGovernance({
    pr: basePr(),
    git: baseGit(),
    reviews: [{ state: 'APPROVED', commitId: 'abc1234', userLogin: 'esparexin', isBot: false }],
  });
  assert.deepEqual(res.failures, []);
});

test('positive: single-maintainer owner PR avoids self-approval deadlock', () => {
  const res = evaluatePrGovernance({
    pr: basePr({ userLogin: 'esparexin' }),
    git: baseGit(),
    reviews: [],
  });
  assert.deepEqual(res.failures, []);
  assert.ok(res.messages.some((m) => m.includes('Single-maintainer mode')));
});

test('negative: rejects missing impact, stale approval, and self-approval', () => {
  const missingImpact = evaluatePrGovernance({
    pr: basePr({ body: body({ impact: '' }) }),
    git: baseGit({ modifiedFiles: ['README.md'] }),
    reviews: [],
  });
  assert.ok(missingImpact.failures.some((f) => f.includes('Business Behavior Impact')));

  const stale = evaluatePrGovernance({
    pr: basePr({ headSha: 'new-sha' }),
    git: baseGit(),
    reviews: [{ state: 'APPROVED', commitId: 'old-sha', userLogin: 'esparexin', isBot: false }],
  });
  assert.ok(stale.failures.some((f) => f.includes('Stale approval detected')));

  const selfApprove = evaluatePrGovernance({
    pr: basePr({ userLogin: 'esparexin' }),
    git: baseGit(),
    reviews: [{ state: 'APPROVED', commitId: 'abc1234', userLogin: 'esparexin', isBot: false }],
  });
  assert.ok(selfApprove.failures.some((f) => f.includes('Self-approval')));
});

test('negative: rejects governance deletion, baseline growth, lockfile drift, and missing tests', () => {
  const res = evaluatePrGovernance({
    pr: basePr({ body: body({ checksRun: '' }) }),
    git: baseGit({
      modifiedFiles: ['frontend/package.json', 'scripts/line-budget-baseline.json', 'backend/src/app.js'],
      deletedFiles: ['AGENTS.md'],
      baselineIncreased: true,
    }),
    reviews: [{ state: 'APPROVED', commitId: 'abc1234', userLogin: 'esparexin', isBot: false }],
  });
  assert.ok(res.failures.some((f) => f.includes('Unauthorized deletion of protected governance file')));
  assert.ok(res.failures.some((f) => f.includes('line-budget-baseline.json')));
  assert.ok(res.failures.some((f) => f.includes('package-lock.json')));
  assert.ok(res.failures.some((f) => f.includes('without corresponding test coverage')));

  const scriptsOnly = evaluatePrGovernance({
    pr: basePr({ userLogin: 'esparexin' }),
    git: baseGit({ modifiedFiles: ['backend/package.json', 'backend/__tests__/launchCatalogue.test.mjs'], lockfileRelevantPackageChange: false }),
    reviews: [],
  });
  assert.deepEqual(scriptsOnly.failures, []);
});

test('Dangerfile TypeScript entrypoint compiles and emits blocking fail() violations', async (t) => {
  let ts;
  try {
    ts = require('typescript');
  } catch {
    t.skip('typescript package not installed');
    return;
  }
  const src = fs.readFileSync(path.join(REPO_ROOT, 'dangerfile.ts'), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const emitted = { fail: [] };
  const mockDanger = {
    danger: {
      git: {
        modified_files: ['backend/src/app.js'],
        created_files: [],
        deleted_files: [],
        head: 'abc1234',
        JSONDiffForFile: async () => ({}),
      },
      github: {
        pr: { body: 'short', additions: 10, deletions: 1, user: { login: 'contributor' }, head: { sha: 'abc1234' } },
        reviews: [],
      },
    },
    fail: (txt) => emitted.fail.push(txt),
    warn: () => {},
    message: () => {},
  };
  const mod = { exports: {} };
  vm.runInThisContext(`(function(exports, require, module) {\n${js}\n})`, { filename: 'dangerfile.ts' })(
    mod.exports,
    (id) => (id === 'danger' ? mockDanger : id.startsWith('.') ? require(path.resolve(REPO_ROOT, id)) : require(id)),
    mod,
  );
  await new Promise((r) => setTimeout(r, 25));
  assert.ok(emitted.fail.length > 0);
});

test('Dangerfile allows scripts-only package.json change and rejects dependency change without package-lock.json', async (t) => {
  let ts;
  try {
    ts = require('typescript');
  } catch {
    t.skip('typescript package not installed');
    return;
  }
  const src = fs.readFileSync(path.join(REPO_ROOT, 'dangerfile.ts'), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;

  const runWithPkgDiff = async (pkgDiff) => {
    const fails = [];
    const mockDanger = {
      danger: {
        git: {
          modified_files: ['backend/package.json', 'backend/__tests__/launchCatalogue.test.mjs'],
          created_files: [],
          deleted_files: [],
          head: 'abc1234',
          JSONDiffForFile: async () => pkgDiff,
        },
        github: { pr: { body: body(), additions: 10, deletions: 2, user: { login: 'esparexin' }, head: { sha: 'abc1234' } }, reviews: [] },
      },
      fail: (txt) => fails.push(txt),
      warn: () => {},
      message: () => {},
    };
    const mod = { exports: {} };
    vm.runInThisContext(`(function(exports, require, module) {\n${js}\n})`, { filename: 'dangerfile.lock.ts' })(
      mod.exports,
      (id) => (id === 'danger' ? mockDanger : id.startsWith('.') ? require(path.resolve(REPO_ROOT, id)) : require(id)),
      mod,
    );
    await new Promise((r) => setTimeout(r, 25));
    return fails;
  };

  assert.deepEqual(await runWithPkgDiff({ scripts: { before: {}, after: {} } }), []);
  const depFails = await runWithPkgDiff({ dependencies: { before: {}, after: {} } });
  assert.ok(depFails.some((f) => f.includes('package-lock.json')));
});
