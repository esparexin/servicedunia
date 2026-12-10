'use strict';

const {
  VALID_CLASSIFICATIONS,
  VALID_IMPACTS,
  validatePrDeclarations,
} = require('./governance-pr-declarations.cjs');
const {
  AUTHORIZED_OWNER_LOGINS,
  SOLE_REPO_OWNER_LOGINS,
  collapseReviewerStates,
  evaluateReviews,
} = require('./governance-pr-reviews.cjs');

const CONVENTIONAL_TITLE_RE =
  /^(feat|fix|chore|docs|refactor|test|ci|build|perf|style|revert)(?:\([a-z0-9._/-]+\))?!?: \S/;

const PROTECTED_GOVERNANCE_MATCHERS = [
  /^AGENTS\.md$/,
  /^ARCHITECTURE\.md$/,
  /^REQUIREMENTS\.md$/,
  /^\.github\//,
  /^dangerfile\.ts$/,
  /^scripts\/check-.*\.sh$/,
  /^scripts\/check-frontend-lint\.mjs$/,
  /^scripts\/check-code-hygiene\.mjs$/,
  /^scripts\/hygiene-audit\.sh$/,
  /^scripts\/scan-secrets\.mjs$/,
  /^scripts\/governance-pr-.*\.cjs$/,
  /^scripts\/(?:line-budget|frontend-lint)-baseline\.json$/,
  /^(?:frontend|backend)\/eslint\.config\.mjs$/,
  /^package\.json$/,
  /^package-lock\.json$/,
  /^(?:frontend|backend|packages\/contracts)\/package\.json$/,
  /^(?:frontend|backend)\/package-lock\.json$/,
];

const PROTECTED_BUSINESS_MATCHERS = [
  /^backend\/server\.js$/,
  /^backend\/src\/app\.js$/,
  /^backend\/src\/(?:config|constants|controllers|middlewares|models|routes|services|utils|validations)\//,
  /^frontend\/(?:app|components|hooks|lib)\//,
  /^frontend\/(?:proxy\.ts|next\.config\.ts)$/,
  /^packages\/contracts\/src\//,
];

const CRITICAL_NON_DELETABLE_GOVERNANCE = [
  /^AGENTS\.md$/,
  /^ARCHITECTURE\.md$/,
  /^REQUIREMENTS\.md$/,
  /^dangerfile\.ts$/,
  /^scripts\/governance-pr-.*\.cjs$/,
  /^scripts\/check-line-budget\.sh$/,
  /^scripts\/check-frontend-lint\.mjs$/,
  /^scripts\/check-code-hygiene\.mjs$/,
  /^scripts\/hygiene-audit\.sh$/,
  /^scripts\/scan-secrets\.mjs$/,
  /^scripts\/(?:line-budget|frontend-lint)-baseline\.json$/,
  /^\.github\/CODEOWNERS$/,
  /^\.github\/PULL_REQUEST_TEMPLATE\.md$/,
  /^\.github\/workflows\/(?:ci|dangerjs-governance)\.yml$/,
];

const matchesAny = (filePath, matchers) => matchers.some((rx) => rx.test(filePath));
const isTestFile = (filePath) =>
  filePath.includes('.test.') || filePath.includes('.spec.') || filePath.includes('/__tests__/');

function checkLockfileSync(modifiedFiles, createdFiles, failures, lockfileRelevantPackageChange) {
  const all = new Set([...modifiedFiles, ...createdFiles]);
  const touchedPkg = ['package.json', 'frontend/package.json', 'backend/package.json', 'packages/contracts/package.json'].some((p) =>
    all.has(p),
  );
  const requiresLockSync =
    lockfileRelevantPackageChange !== undefined ? Boolean(lockfileRelevantPackageChange) : touchedPkg;
  if (touchedPkg && requiresLockSync && !all.has('package-lock.json')) {
    failures.push('Workspace `package.json` changed without updating root `package-lock.json`.');
  }
}

function checkLayerTestCoverage(allChangedFiles, nonDeletedChangedFiles, failures) {
  const nonTestChanges = allChangedFiles.filter((f) => !isTestFile(f));
  const testChanges = nonDeletedChangedFiles.filter((f) => isTestFile(f));

  const touchesContracts = nonTestChanges.some((f) => /^packages\/contracts\/src\//.test(f));
  const touchesBackend = nonTestChanges.some((f) => /^backend\/(?:server\.js|src\/)/.test(f));
  const touchesFrontend = nonTestChanges.some((f) =>
    /^frontend\/(?:app\/|components\/|hooks\/|lib\/|proxy\.ts$|next\.config\.ts$)/.test(f),
  );
  const touchesFrontendUi = nonTestChanges.some((f) => /^frontend\/(?:components\/|hooks\/|app\/.*\.(?:tsx|css)$)/.test(f));

  if (touchesContracts && !testChanges.some((f) => /^(?:packages\/contracts|backend|frontend)\/__tests__\//.test(f) || isTestFile(f))) {
    failures.push('`packages/contracts/src/` modified without regression test coverage.');
  }
  if (touchesBackend && !testChanges.some((f) => f.startsWith('backend/'))) {
    failures.push('Backend source files modified without `backend/__tests__/` regression test coverage.');
  }
  if (touchesFrontend && !testChanges.some((f) => f.startsWith('frontend/'))) {
    failures.push('Frontend source files modified without `frontend/__tests__/` regression test coverage.');
  }

  return {
    touchesContracts,
    touchesBackend,
    touchesFrontend,
    touchesFrontendUi,
    touchesRuntimeLayers: touchesContracts || touchesBackend || touchesFrontend,
  };
}

function evaluatePrGovernance(ctx) {
  const failures = [];
  const warnings = [];
  const messages = [];
  const pr = ctx.pr || {};
  const git = ctx.git || {};
  const reviewMetadataAvailable = ctx.reviewMetadataAvailable !== false && Array.isArray(ctx.reviews);
  const reviews = Array.isArray(ctx.reviews) ? ctx.reviews : [];

  const modifiedFiles = Array.isArray(git.modifiedFiles) ? git.modifiedFiles : [];
  const createdFiles = Array.isArray(git.createdFiles) ? git.createdFiles : [];
  const deletedFiles = Array.isArray(git.deletedFiles) ? git.deletedFiles : [];
  const allChangedFiles = [...modifiedFiles, ...createdFiles, ...deletedFiles];
  const nonDeletedChangedFiles = [...modifiedFiles, ...createdFiles];

  if (typeof pr.title === 'string' && !CONVENTIONAL_TITLE_RE.test(pr.title.trim())) {
    failures.push('PR title must follow Conventional Commits (`<type>(<scope>): <summary>`).');
  }
  if (Number(pr.additions || 0) + Number(pr.deletions || 0) > 600) {
    warnings.push(`PR size warning: ${Number(pr.additions || 0) + Number(pr.deletions || 0)} lines changed (prefer small single-category PRs).`);
  }

  checkLockfileSync(modifiedFiles, createdFiles, failures, git.lockfileRelevantPackageChange);

  if (
    allChangedFiles.includes('scripts/line-budget-baseline.json') ||
    allChangedFiles.includes('scripts/frontend-lint-baseline.json')
  ) {
    if (git.baselineIncreased || git.baselineNonEmpty) {
      failures.push('Permanent Zero-Baseline Lock: `scripts/line-budget-baseline.json` and `scripts/frontend-lint-baseline.json` must remain `{}`.');
    } else {
      messages.push('Baseline lock file touched while remaining `{}`.');
    }
  }

  for (const finding of Array.isArray(git.bypassFindings) ? git.bypassFindings : []) failures.push(finding);
  for (const warnText of Array.isArray(git.bypassWarnings) ? git.bypassWarnings : []) warnings.push(warnText);
  for (const delFile of deletedFiles) {
    if (matchesAny(delFile, CRITICAL_NON_DELETABLE_GOVERNANCE)) {
      failures.push(`Unauthorized deletion of protected governance file: \`${delFile}\`.`);
    }
  }

  const changeScope = checkLayerTestCoverage(allChangedFiles, nonDeletedChangedFiles, failures);
  const { cleanBody, impact, matchedClasses } = validatePrDeclarations(String(pr.body || ''), failures, changeScope);
  const touchesProtectedGovernance = allChangedFiles.some((f) => matchesAny(f, PROTECTED_GOVERNANCE_MATCHERS));
  const touchesProtectedBusiness = allChangedFiles.some((f) => !isTestFile(f) && matchesAny(f, PROTECTED_BUSINESS_MATCHERS));
  const hasTestChanges = nonDeletedChangedFiles.some((f) => isTestFile(f));

  if (touchesProtectedBusiness && !hasTestChanges) {
    failures.push('Protected business/UI/contracts code was modified without corresponding test coverage (`.test.` / `.spec.` / `__tests__/`).');
  }

  const { validApprovals, staleApprovals } = evaluateReviews({
    prAuthor: String(pr.userLogin || '').trim(),
    headSha: String(pr.headSha || '').trim(),
    reviewMetadataAvailable,
    reviews,
    authorizedReviewers: Array.isArray(ctx.authorizedReviewers) ? ctx.authorizedReviewers : AUTHORIZED_OWNER_LOGINS,
    soleOwnerLogins: Array.isArray(ctx.soleOwnerLogins) ? ctx.soleOwnerLogins : SOLE_REPO_OWNER_LOGINS,
    requiresReview: touchesProtectedBusiness || touchesProtectedGovernance || (impact !== null && impact !== 'NONE'),
    cleanBody,
    failures,
    messages,
  });

  return {
    failures,
    warnings,
    messages,
    metadata: {
      impact,
      matchedClasses,
      touchesProtectedBusiness,
      touchesProtectedGovernance,
      ...changeScope,
      validApprovalsCount: validApprovals.length,
      staleApprovalsCount: staleApprovals.length,
    },
  };
}

module.exports = {
  AUTHORIZED_OWNER_LOGINS,
  VALID_CLASSIFICATIONS,
  VALID_IMPACTS,
  collapseReviewerStates,
  evaluatePrGovernance,
};
