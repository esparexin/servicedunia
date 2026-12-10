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
    scope: 'Harden booking service validation',
    classification: 'GOVERNANCE FOUNDATION',
    impact: 'NONE',
    before: 'Legacy behavior lacked regression checks.',
    after: 'Hardened governance and regression checks enforced.',
    evidence: 'AGENTS.md, ARCHITECTURE.md, REQUIREMENTS.md.',
    reused: 'Reused @servicedunia/contracts schemas and bookingService helpers.',
    consumers: 'backend/src/controllers/booking.controller.js and backend/__tests__/.',
    coverage: 'backend/__tests__/booking.test.mjs',
    skills: 'None applicable (backend-only test/service update; audited AGENTS.md).',
    uiStandards: 'N/A — backend-only change',
    uiMethod: 'N/A — backend-only change',
    checksRun: 'npm run line-budget, npm run hygiene, npm run test, npm run build',
    mockedVsReal: 'Mocked DangerJS unit tests + real bash ratchet fixture tests.',
    implApproval: 'Explicit owner scope approval recorded.',
    reqApproval: 'N/A — parity/governance change only (Impact: NONE)',
    finalAcceptance: 'Pending (AWAITING OWNER ACCEPTANCE)',
    mergeAuth: 'Pending explicit owner authorization',
    deployAuth: 'Pending explicit owner authorization',
    risks: 'Requires GitHub branch protection checks to remain enabled.',
    ...overrides,
  };
  return [
    '## Approved Task Scope', `- **Task / PR Scope**: ${f.scope}`,
    '## Finding Classification', `- **Classification**: ${f.classification}`,
    '## Business Behavior Impact', `- **Impact**: ${f.impact}`,
    '## Before-and-After Behavior', `- **Before**: ${f.before}`, `- **After**: ${f.after}`,
    '## Business Requirement Evidence', `- **Evidence**: ${f.evidence}`,
    '## Architecture, Reuse & Consumer Impact',
    `- **Canonical Code Reused**: ${f.reused}`, `- **Affected Consumers**: ${f.consumers}`,
    `- **Regression Coverage**: ${f.coverage}`, `- **Applicable Skills Used**: ${f.skills}`,
    '## UI/UX & Accessibility Evidence',
    `- **Standards & States Checked**: ${f.uiStandards}`, `- **Visual & Browser Verification**: ${f.uiMethod}`,
    '## Verification Results', `- **Checks Run**: ${f.checksRun}`, `- **Mocked vs Real Integration Testing**: ${f.mockedVsReal}`,
    '## Approval & Authorization References',
    `- **Owner Implementation Approval**: ${f.implApproval}`, `- **Business Requirement Approval**: ${f.reqApproval}`,
    `- **Final Owner Acceptance**: ${f.finalAcceptance}`, `- **Merge Authorization**: ${f.mergeAuth}`,
    `- **Deployment Authorization**: ${f.deployAuth}`,
    '## Remaining Risks & Limitations', `- **Risks / Limitations**: ${f.risks}`,
  ].join('\n');
}

const basePr = (over = {}) => ({
  title: 'chore(governance): harden CI and PR governance',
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
  baselineNonEmpty: false,
  ...over,
});

test('positive: contributor PR with owner approval and single-maintainer owner PR pass', () => {
  const contrib = evaluatePrGovernance({
    pr: basePr(),
    git: baseGit(),
    reviews: [{ state: 'APPROVED', commitId: 'abc1234', userLogin: 'esparexin', isBot: false }],
  });
  assert.deepEqual(contrib.failures, []);

  const owner = evaluatePrGovernance({
    pr: basePr({ userLogin: 'esparexin' }),
    git: baseGit(),
    reviews: [],
  });
  assert.deepEqual(owner.failures, []);
  assert.ok(owner.messages.some((m) => m.includes('Single-maintainer mode')));
});

test('negative: rejects non-conventional title, missing impact, stale approval, and self-approval', () => {
  const badTitle = evaluatePrGovernance({
    pr: basePr({ title: 'Update stuff', userLogin: 'esparexin' }),
    git: baseGit({ modifiedFiles: ['README.md'] }),
    reviews: [],
  });
  assert.ok(badTitle.failures.some((f) => f.includes('Conventional Commits')));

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

test('negative: enforces contracts protection, UI/UX evidence, baseline lock, and lockfile sync', () => {
  const contractsNoTest = evaluatePrGovernance({
    pr: basePr({ userLogin: 'esparexin', body: body({ reused: 'N/A', consumers: 'N/A' }) }),
    git: baseGit({ modifiedFiles: ['packages/contracts/src/enums.ts'] }),
    reviews: [],
  });
  assert.ok(contractsNoTest.failures.some((f) => f.includes('packages/contracts/src/')));
  assert.ok(contractsNoTest.failures.some((f) => f.includes('Canonical Code Reused')));
  assert.ok(contractsNoTest.failures.some((f) => f.includes('Affected Consumers')));

  const uiMissingEvidence = evaluatePrGovernance({
    pr: basePr({ userLogin: 'esparexin' }),
    git: baseGit({ modifiedFiles: ['frontend/components/Header.tsx', 'frontend/__tests__/ui-architecture.test.mjs'] }),
    reviews: [],
  });
  assert.ok(uiMissingEvidence.failures.some((f) => f.includes('Applicable Skills Used')));
  assert.ok(uiMissingEvidence.failures.some((f) => f.includes('Standards & States Checked')));
  assert.ok(uiMissingEvidence.failures.some((f) => f.includes('Visual & Browser Verification')));

  const uiWithEvidence = evaluatePrGovernance({
    pr: basePr({
      userLogin: 'esparexin',
      body: body({
        skills: 'modern-web-guidance, a11y-debugging',
        uiStandards: 'Mobile 375x812 no overflow, navigation ARIA, loading/error states, dialog focus trap.',
        uiMethod: 'Verified via frontend/__tests__/ui-architecture.test.mjs and manual desktop/mobile check.',
      }),
    }),
    git: baseGit({ modifiedFiles: ['frontend/components/Header.tsx', 'frontend/__tests__/ui-architecture.test.mjs'] }),
    reviews: [],
  });
  assert.deepEqual(uiWithEvidence.failures, []);

  const govRes = evaluatePrGovernance({
    pr: basePr({ body: body({ checksRun: '' }) }),
    git: baseGit({
      modifiedFiles: ['frontend/package.json', 'scripts/line-budget-baseline.json', 'backend/src/app.js'],
      deletedFiles: ['AGENTS.md'],
      baselineNonEmpty: true,
    }),
    reviews: [{ state: 'APPROVED', commitId: 'abc1234', userLogin: 'esparexin', isBot: false }],
  });
  assert.ok(govRes.failures.some((f) => f.includes('Unauthorized deletion')));
  assert.ok(govRes.failures.some((f) => f.includes('Permanent Zero-Baseline Lock')));
  assert.ok(govRes.failures.some((f) => f.includes('package-lock.json')));
  assert.ok(govRes.failures.some((f) => f.includes('backend/__tests__/')));
});

async function runDangerfileWithMock(mockGit, mockPr = { title: 'fix(ui): test', body: body(), additions: 10, deletions: 1, user: { login: 'esparexin' }, head: { sha: 'abc1234' } }) {
  const ts = require('typescript');
  const src = fs.readFileSync(path.join(REPO_ROOT, 'dangerfile.ts'), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const emitted = { fail: [], warn: [] };
  const mockDanger = {
    danger: { git: mockGit, github: { pr: mockPr, reviews: [] } },
    fail: (txt) => emitted.fail.push(txt),
    warn: (txt) => emitted.warn.push(txt),
    message: () => {},
  };
  const mod = { exports: {} };
  vm.runInThisContext(`(function(exports, require, module) {\n${js}\n})`, { filename: 'dangerfile.ts' })(
    mod.exports,
    (id) => (id === 'danger' ? mockDanger : id.startsWith('.') ? require(path.resolve(REPO_ROOT, id)) : require(id)),
    mod,
  );
  await new Promise((r) => setTimeout(r, 30));
  return emitted;
}

test('Dangerfile blocks eslint-disable additions, compressed code lines, and non-lockfile pkg drift', async (t) => {
  try {
    require('typescript');
  } catch {
    t.skip('typescript package not installed');
    return;
  }

  const bypassRes = await runDangerfileWithMock({
    modified_files: ['backend/src/app.js', 'backend/__tests__/smoke.test.mjs'],
    created_files: [],
    deleted_files: [],
    head: 'abc1234',
    JSONDiffForFile: async () => ({}),
    diffForFile: async (file) =>
      file === 'backend/src/app.js' ? { added: '+// eslint-disable-next-line no-unused-vars\n+const x = 1;' } : { added: '' },
  });
  assert.ok(bypassRes.fail.some((f) => f.includes('eslint-disable')));

  const selfRegexRes = await runDangerfileWithMock({
    modified_files: ['dangerfile.ts'],
    created_files: [],
    deleted_files: [],
    head: 'abc1234',
    JSONDiffForFile: async () => ({}),
    diffForFile: async () => ({
      added: "+      if (/(?:\\/\\/|\\/\\*)\\s*eslint-disable(?:-next-line|-line)?\\b/.test(trimmed)) {",
    }),
  });
  assert.deepEqual(selfRegexRes.fail, []);

  const scriptsOnly = await runDangerfileWithMock({
    modified_files: ['backend/package.json', 'backend/__tests__/launchCatalogue.test.mjs'],
    created_files: [],
    deleted_files: [],
    head: 'abc1234',
    JSONDiffForFile: async () => ({ scripts: { before: {}, after: {} } }),
    diffForFile: async () => ({ added: '' }),
  });
  assert.deepEqual(scriptsOnly.fail, []);

  const depDrift = await runDangerfileWithMock({
    modified_files: ['backend/package.json', 'backend/__tests__/launchCatalogue.test.mjs'],
    created_files: [],
    deleted_files: [],
    head: 'abc1234',
    JSONDiffForFile: async () => ({ dependencies: { before: {}, after: {} } }),
    diffForFile: async () => ({ added: '' }),
  });
  assert.ok(depDrift.fail.some((f) => f.includes('package-lock.json')));
});
